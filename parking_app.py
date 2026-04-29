from flask import Flask, render_template, request, jsonify
from parking_queue import ParkingQueue
from vehicle import Vehicle
import json
import os
import uuid
from datetime import datetime

app = Flask(__name__)

# Initialize the parking queue
parking = ParkingQueue(max_capacity=50)
exited_vehicles = []
total_vehicles_served = 0

# Data persistence file
DATA_FILE = "data/parking.json"

def load_parking_data():
    """Load parking state from JSON file."""
    global parking, exited_vehicles, total_vehicles_served
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, 'r') as f:
                data = json.load(f)
                # Load parked vehicles
                for vehicle_data in data.get("parked_vehicles", []):
                    vehicle = Vehicle.from_dict(vehicle_data)
                    parking.park_vehicle(vehicle)
                # Load exited vehicles
                exited_vehicles = [Vehicle.from_dict(v) for v in data.get("exited_vehicles", [])]
                total_vehicles_served = data.get("total_vehicles_served", 0)
        except Exception as e:
            print(f"Error loading parking data: {e}")

def save_parking_data():
    """Save parking state to JSON file."""
    os.makedirs("data", exist_ok=True)
    data = {
        "parked_vehicles": [v.to_dict() for v in parking.display()],
        "exited_vehicles": [v.to_dict() for v in exited_vehicles[-100:]],  # Keep last 100
        "total_vehicles_served": total_vehicles_served
    }
    try:
        with open(DATA_FILE, 'w') as f:
            json.dump(data, f, indent=2, default=str)
    except Exception as e:
        print(f"Error saving parking data: {e}")

# Load parking data on startup
load_parking_data()

@app.route('/')
def index():
    """Serve the main page."""
    return render_template('parking.html')

@app.route('/api/vehicles', methods=['GET'])
def get_vehicles():
    """Get all vehicles currently parked."""
    vehicles = [v.to_dict() for v in parking.display()]
    return jsonify({
        "vehicles": vehicles,
        "queue_size": parking.size(),
        "available_spots": parking.available_spots(),
        "max_capacity": parking.max_capacity
    })

@app.route('/api/vehicles', methods=['POST'])
def park_vehicle():
    """Park a new vehicle (entry)."""
    data = request.json
    license_plate = data.get('license_plate', '').strip().upper()
    vehicle_type = data.get('vehicle_type', 'Car')
    owner_name = data.get('owner_name', '').strip()
    
    # Validation
    if not license_plate:
        return jsonify({"error": "License plate is required"}), 400
    
    # Check if vehicle is already parked
    existing = parking.find_vehicle(license_plate)
    if existing:
        return jsonify({"error": "Vehicle is already parked"}), 400
    
    # Check if parking is full
    if parking.is_full():
        return jsonify({"error": "Parking is full"}), 400
    
    # Create new vehicle
    vehicle_id = str(uuid.uuid4())
    vehicle = Vehicle(vehicle_id, license_plate, vehicle_type, owner_name)
    
    if parking.park_vehicle(vehicle):
        save_parking_data()
        return jsonify({
            "message": "Vehicle parked successfully",
            "vehicle": vehicle.to_dict(),
            "position": parking.size()  # Position in queue
        }), 201
    else:
        return jsonify({"error": "Failed to park vehicle"}), 500

@app.route('/api/vehicles/exit', methods=['POST'])
def exit_vehicle():
    """Exit the first vehicle in queue (FIFO - first in, first out)."""
    if parking.is_empty():
        return jsonify({"error": "Parking is empty"}), 400
    
    vehicle = parking.exit_vehicle()
    if vehicle:
        exited_vehicles.append(vehicle)
        total_vehicles_served += 1
        save_parking_data()
        return jsonify({
            "message": "Vehicle exited successfully",
            "vehicle": vehicle.to_dict()
        })
    return jsonify({"error": "Failed to exit vehicle"}), 500

@app.route('/api/vehicles/<license_plate>', methods=['DELETE'])
def remove_vehicle(license_plate):
    """Remove a specific vehicle by license plate (emergency exit)."""
    vehicle = parking.find_vehicle(license_plate)
    if not vehicle:
        return jsonify({"error": "Vehicle not found"}), 404
    
    if parking.remove_vehicle(license_plate):
        vehicle.exit_vehicle()
        exited_vehicles.append(vehicle)
        save_parking_data()
        return jsonify({
            "message": "Vehicle removed successfully",
            "vehicle": vehicle.to_dict()
        })
    return jsonify({"error": "Failed to remove vehicle"}), 500

@app.route('/api/vehicles/clear', methods=['DELETE'])
def clear_parking():
    """Clear all vehicles from parking."""
    parking.clear()
    save_parking_data()
    return jsonify({"message": "Parking cleared successfully"})

@app.route('/api/parking/status', methods=['GET'])
def get_status():
    """Get parking statistics."""
    vehicles = parking.display()
    vehicle_types = {}
    for v in vehicles:
        vehicle_types[v.vehicle_type] = vehicle_types.get(v.vehicle_type, 0) + 1
    
    return jsonify({
        "parked_count": parking.size(),
        "available_spots": parking.available_spots(),
        "max_capacity": parking.max_capacity,
        "total_served": total_vehicles_served,
        "exited_count": len(exited_vehicles),
        "vehicle_types": vehicle_types,
        "next_to_exit": parking.peek().to_dict() if parking.peek() else None,
        "utilization_percent": round((parking.size() / parking.max_capacity) * 100, 1) if parking.max_capacity > 0 else 0
    })

@app.route('/api/vehicles/history', methods=['GET'])
def get_history():
    """Get exited vehicles history."""
    history = [v.to_dict() for v in exited_vehicles[-20:]]  # Last 20 vehicles
    return jsonify({"history": history})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)

