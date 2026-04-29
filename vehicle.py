from datetime import datetime
from typing import Optional

class Vehicle:
    """Represents a vehicle in the parking queue."""
    
    def __init__(self, vehicle_id: str, license_plate: str, vehicle_type: str, owner_name: str = ""):
        self.vehicle_id = vehicle_id
        self.license_plate = license_plate.upper()
        self.vehicle_type = vehicle_type  # Car, Motorcycle, Truck, etc.
        self.owner_name = owner_name
        self.entry_time = datetime.now()
        self.entry_date = self.entry_time.strftime("%Y-%m-%d")
        self.entry_timestamp = self.entry_time.strftime("%Y-%m-%d %H:%M:%S")
        self.exit_time = None
        self.status = "parked"  # parked, exited
        self.parking_duration = None  # in minutes
    
    def exit_vehicle(self):
        """Mark vehicle as exited and calculate parking duration."""
        self.exit_time = datetime.now()
        self.status = "exited"
        duration = self.exit_time - self.entry_time
        self.parking_duration = int(duration.total_seconds() / 60)  # Duration in minutes
    
    def to_dict(self) -> dict:
        """Convert Vehicle to dictionary for JSON serialization."""
        return {
            "vehicle_id": self.vehicle_id,
            "license_plate": self.license_plate,
            "vehicle_type": self.vehicle_type,
            "owner_name": self.owner_name,
            "entry_date": self.entry_date,
            "entry_timestamp": self.entry_timestamp,
            "entry_time": self.entry_time.isoformat(),
            "exit_time": self.exit_time.isoformat() if self.exit_time else None,
            "status": self.status,
            "parking_duration": self.parking_duration
        }
    
    @classmethod
    def from_dict(cls, data: dict) -> 'Vehicle':
        """Create Vehicle from dictionary."""
        vehicle = cls(
            data["vehicle_id"],
            data["license_plate"],
            data["vehicle_type"],
            data.get("owner_name", "")
        )
        vehicle.entry_date = data.get("entry_date", vehicle.entry_date)
        vehicle.entry_timestamp = data.get("entry_timestamp", vehicle.entry_timestamp)
        vehicle.status = data.get("status", "parked")
        vehicle.parking_duration = data.get("parking_duration")
        if data.get("exit_time"):
            vehicle.exit_time = datetime.fromisoformat(data["exit_time"])
        return vehicle

