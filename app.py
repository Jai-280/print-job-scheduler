from flask import Flask, render_template, request, jsonify
from queue import Queue
from job import PrintJob
import json
import os
import uuid
from datetime import datetime

app = Flask(__name__)

# Initialize the queue
print_queue = Queue()
completed_jobs = []
processed_count = 0

# Data persistence file
DATA_FILE = "data/jobs.json"

def load_queue():
    """Load queue state from JSON file."""
    global print_queue, completed_jobs, processed_count
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, 'r') as f:
                data = json.load(f)
                # Load pending jobs
                for job_data in data.get("queue", []):
                    job = PrintJob.from_dict(job_data)
                    print_queue.enqueue(job)
                # Load completed jobs
                completed_jobs = [PrintJob.from_dict(j) for j in data.get("completed", [])]
                processed_count = data.get("processed_count", 0)
        except Exception as e:
            print(f"Error loading queue: {e}")

def save_queue():
    """Save queue state to JSON file."""
    os.makedirs("data", exist_ok=True)
    data = {
        "queue": [job.to_dict() for job in print_queue.display()],
        "completed": [job.to_dict() for job in completed_jobs[-50:]],  # Keep last 50
        "processed_count": processed_count
    }
    try:
        with open(DATA_FILE, 'w') as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        print(f"Error saving queue: {e}")

# Load queue on startup
load_queue()

@app.route('/')
def index():
    """Serve the main page."""
    return render_template('index.html')

@app.route('/api/jobs', methods=['GET'])
def get_jobs():
    """Get all jobs in the queue."""
    jobs = [job.to_dict() for job in print_queue.display()]
    return jsonify({
        "jobs": jobs,
        "queue_size": print_queue.size()
    })

@app.route('/api/jobs', methods=['POST'])
def add_job():
    """Add a new print job to the queue."""
    data = request.json
    document_name = data.get('document_name', '').strip()
    pages = data.get('pages', 0)
    
    # Validation
    if not document_name:
        return jsonify({"error": "Document name is required"}), 400
    if not isinstance(pages, int) or pages <= 0:
        return jsonify({"error": "Pages must be a positive integer"}), 400
    
    # Create new job
    job_id = str(uuid.uuid4())
    job = PrintJob(job_id, document_name, pages)
    print_queue.enqueue(job)
    save_queue()
    
    return jsonify({
        "message": "Job added successfully",
        "job": job.to_dict()
    }), 201

@app.route('/api/jobs/<job_id>', methods=['DELETE'])
def cancel_job(job_id):
    """Cancel a specific job by ID."""
    job = print_queue.get_job_by_id(job_id)
    if not job:
        return jsonify({"error": "Job not found"}), 404
    
    if print_queue.remove_job(job_id):
        job.status = "cancelled"
        save_queue()
        return jsonify({
            "message": "Job cancelled successfully",
            "job": job.to_dict()
        })
    return jsonify({"error": "Failed to cancel job"}), 500

@app.route('/api/jobs/process', methods=['POST'])
def process_job():
    """Process the next job in the queue (dequeue)."""
    if print_queue.is_empty():
        return jsonify({"error": "Queue is empty"}), 400
    
    job = print_queue.dequeue()
    if job:
        job.status = "printing"
        # Simulate processing time (in real app, this would be async)
        # For now, we'll mark it as completed immediately
        job.status = "completed"
        completed_jobs.append(job)
        processed_count += 1
        save_queue()
        return jsonify({
            "message": "Job processed successfully",
            "job": job.to_dict()
        })
    return jsonify({"error": "Failed to process job"}), 500

@app.route('/api/jobs/clear', methods=['DELETE'])
def clear_queue():
    """Clear all jobs from the queue."""
    print_queue.clear()
    save_queue()
    return jsonify({"message": "Queue cleared successfully"})

@app.route('/api/queue/status', methods=['GET'])
def get_status():
    """Get queue statistics."""
    jobs = print_queue.display()
    total_pages = sum(job.pages for job in jobs)
    avg_pages = total_pages / len(jobs) if jobs else 0
    
    return jsonify({
        "queue_size": print_queue.size(),
        "total_pages": total_pages,
        "average_pages": round(avg_pages, 2),
        "processed_count": processed_count,
        "completed_count": len(completed_jobs),
        "next_job": print_queue.peek().to_dict() if print_queue.peek() else None
    })

@app.route('/api/jobs/history', methods=['GET'])
def get_history():
    """Get completed jobs history."""
    history = [job.to_dict() for job in completed_jobs[-10:]]  # Last 10 jobs
    return jsonify({"history": history})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)

