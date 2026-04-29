from collections import deque
from typing import Optional, List
from vehicle import Vehicle

class ParkingQueue:
    """Custom Queue implementation for parking management using FIFO (First-In-First-Out) principle."""
    
    def __init__(self, max_capacity: int = 50):
        """Initialize parking queue with maximum capacity."""
        self._vehicles = deque()
        self.max_capacity = max_capacity
    
    def park_vehicle(self, vehicle: Vehicle) -> bool:
        """Add a vehicle to the parking queue (enqueue)."""
        if self.is_full():
            return False
        self._vehicles.append(vehicle)
        return True
    
    def exit_vehicle(self) -> Optional[Vehicle]:
        """Remove and return the first vehicle from the queue (dequeue - FIFO)."""
        if self.is_empty():
            return None
        vehicle = self._vehicles.popleft()
        vehicle.exit_vehicle()
        return vehicle
    
    def peek(self) -> Optional[Vehicle]:
        """Return the first vehicle in queue without removing it."""
        if self.is_empty():
            return None
        return self._vehicles[0]
    
    def is_empty(self) -> bool:
        """Check if parking is empty."""
        return len(self._vehicles) == 0
    
    def is_full(self) -> bool:
        """Check if parking is full."""
        return len(self._vehicles) >= self.max_capacity
    
    def size(self) -> int:
        """Return the number of vehicles currently parked."""
        return len(self._vehicles)
    
    def available_spots(self) -> int:
        """Return the number of available parking spots."""
        return self.max_capacity - self.size()
    
    def display(self) -> List[Vehicle]:
        """Return all vehicles in the queue as a list (first in to last in)."""
        return list(self._vehicles)
    
    def clear(self) -> None:
        """Remove all vehicles from the parking queue."""
        self._vehicles.clear()
    
    def find_vehicle(self, license_plate: str) -> Optional[Vehicle]:
        """Find a vehicle by license plate without removing it."""
        for vehicle in self._vehicles:
            if vehicle.license_plate.upper() == license_plate.upper():
                return vehicle
        return None
    
    def remove_vehicle(self, license_plate: str) -> bool:
        """Remove a specific vehicle by license plate (emergency exit)."""
        original_size = self.size()
        self._vehicles = deque([v for v in self._vehicles if v.license_plate.upper() != license_plate.upper()])
        return self.size() < original_size

