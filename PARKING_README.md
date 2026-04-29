# Hotel Car Parking Management System

A modern web-based Car Parking Management System implementing Queue (FIFO) data structure using Python Flask backend with an interactive frontend.

## Features

- **Queue-based FIFO System**: First car in, first car out (FIFO principle)
- **Real-time Parking Visualization**: Animated parking lot display showing vehicles in order
- **Statistics Dashboard**: Live metrics including parked vehicles, available spots, and utilization
- **Vehicle Management**: Park vehicles, exit vehicles (FIFO), and remove specific vehicles
- **Time & Date Tracking**: Track entry time, date, and parking duration for each vehicle
- **Vehicle History**: Track recently exited vehicles with duration
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Data Persistence**: Parking state is saved to JSON file

## Technology Stack

- **Backend**: Python Flask
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Data Structure**: Custom Queue implementation using collections.deque
- **Storage**: JSON file-based persistence

## Installation

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python parking_app.py
```

Or use the batch file (Windows):
```bash
run_parking.bat
```

3. Open your browser and navigate to:
```
http://localhost:5000
```

## Project Structure

```
print-job-scheduler/
├── parking_app.py        # Flask application (main backend)
├── parking_queue.py      # Custom Queue data structure implementation
├── vehicle.py            # Vehicle class definition
├── templates/
│   └── parking.html      # Main web interface
├── static/
│   ├── css/
│   │   └── parking.css   # Modern styling
│   └── js/
│       └── parking.js    # Frontend interactivity
├── data/
│   └── parking.json      # Parking data persistence
└── requirements.txt      # Python dependencies
```

## API Endpoints

- `GET /` - Serve main page
- `POST /api/vehicles` - Park a new vehicle
- `GET /api/vehicles` - Get all vehicles currently parked
- `POST /api/vehicles/exit` - Exit first vehicle (FIFO)
- `DELETE /api/vehicles/<license_plate>` - Remove specific vehicle
- `DELETE /api/vehicles/clear` - Clear all vehicles
- `GET /api/parking/status` - Get parking statistics
- `GET /api/vehicles/history` - Get exited vehicles history

## Usage

1. **Park a Vehicle**: 
   - Enter license plate number (required)
   - Select vehicle type (Car, Motorcycle, SUV, Truck, Van)
   - Optionally enter owner name
   - Click "Park Vehicle"
   - The system records entry time and date automatically

2. **Exit Vehicle (FIFO)**: 
   - Click "Exit First Vehicle (FIFO)" to remove the first car that entered
   - The system calculates parking duration automatically

3. **Remove Specific Vehicle**: 
   - Click the ✕ button on any vehicle card to remove it

4. **View Statistics**: 
   - Monitor parking metrics in real-time
   - See utilization percentage, available spots, and total vehicles served

5. **View History**: 
   - Check recently exited vehicles with their parking duration

## Queue Data Structure

The ParkingQueue class implements the following methods:
- `park_vehicle(vehicle)` - Add vehicle to rear of queue (enqueue)
- `exit_vehicle()` - Remove and return first vehicle (dequeue - FIFO)
- `peek()` - View first vehicle without removing
- `is_empty()` - Check if parking is empty
- `is_full()` - Check if parking is full
- `size()` - Get number of parked vehicles
- `available_spots()` - Get available parking spots
- `display()` - Get all vehicles as list
- `clear()` - Remove all vehicles
- `find_vehicle(license_plate)` - Find vehicle by license plate
- `remove_vehicle(license_plate)` - Remove specific vehicle

## Key Features

### FIFO Principle
- First vehicle that enters is the first to exit
- Ensures fair parking management
- No priority system - all vehicles treated equally

### Time Tracking
- Automatic entry time and date recording
- Parking duration calculation on exit
- Display of entry time and date for each vehicle

### Real-time Updates
- Auto-refreshes every 3 seconds
- Live statistics dashboard
- Animated queue visualization

## Future Enhancements

- Priority parking for VIP guests
- Multiple parking zones
- Payment integration
- Parking slot reservation
- Vehicle search functionality
- Parking fee calculation based on duration
- Email/SMS notifications

## License

This project is created for educational purposes as part of a Data Structures course.

