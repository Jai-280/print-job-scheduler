from collections import deque
from typing import Optional, List
from job import PrintJob

class Queue:
    """Custom Queue implementation using FIFO (First-In-First-Out) principle."""
    
    def __init__(self):
        """Initialize an empty queue."""
        self._items = deque()
    
    def enqueue(self, item: PrintJob) -> None:
        """Add an item to the rear of the queue."""
        self._items.append(item)
    
    def dequeue(self) -> Optional[PrintJob]:
        """Remove and return the item from the front of the queue."""
        if self.is_empty():
            return None
        return self._items.popleft()
    
    def peek(self) -> Optional[PrintJob]:
        """Return the item at the front of the queue without removing it."""
        if self.is_empty():
            return None
        return self._items[0]
    
    def is_empty(self) -> bool:
        """Check if the queue is empty."""
        return len(self._items) == 0
    
    def size(self) -> int:
        """Return the number of items in the queue."""
        return len(self._items)
    
    def display(self) -> List[PrintJob]:
        """Return all items in the queue as a list (front to rear)."""
        return list(self._items)
    
    def clear(self) -> None:
        """Remove all items from the queue."""
        self._items.clear()
    
    def remove_job(self, job_id: str) -> bool:
        """Remove a specific job by ID from the queue."""
        original_size = self.size()
        self._items = deque([job for job in self._items if job.job_id != job_id])
        return self.size() < original_size
    
    def get_job_by_id(self, job_id: str) -> Optional[PrintJob]:
        """Get a job by its ID without removing it."""
        for job in self._items:
            if job.job_id == job_id:
                return job
        return None

