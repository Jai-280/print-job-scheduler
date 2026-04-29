from datetime import datetime
from typing import Optional

class PrintJob:
    """Represents a print job in the queue."""
    
    def __init__(self, job_id: str, document_name: str, pages: int):
        self.job_id = job_id
        self.document_name = document_name
        self.pages = pages
        self.timestamp = datetime.now().isoformat()
        self.status = "pending"  # pending, printing, completed, cancelled
        self.priority = 0  # For future enhancement
    
    def to_dict(self) -> dict:
        """Convert PrintJob to dictionary for JSON serialization."""
        return {
            "job_id": self.job_id,
            "document_name": self.document_name,
            "pages": self.pages,
            "timestamp": self.timestamp,
            "status": self.status,
            "priority": self.priority
        }
    
    @classmethod
    def from_dict(cls, data: dict) -> 'PrintJob':
        """Create PrintJob from dictionary."""
        job = cls(data["job_id"], data["document_name"], data["pages"])
        job.timestamp = data.get("timestamp", job.timestamp)
        job.status = data.get("status", "pending")
        job.priority = data.get("priority", 0)
        return job

