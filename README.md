# Print Job Scheduler

A modern web-based Print Job Scheduler implementing Queue (FIFO) data structure using Python Flask backend with an interactive frontend.

## Features

- **Queue-based FIFO System**: Jobs are processed in First-In-First-Out order
- **Real-time Queue Visualization**: Animated queue display showing jobs in order
- **Statistics Dashboard**: Live metrics including queue size, processed jobs, and page statistics
- **Job Management**: Add, cancel, and process print jobs
- **Print Simulation**: Animated printing process with progress indicators
- **Job History**: Track recently completed jobs
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Data Persistence**: Queue state is saved to JSON file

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
python app.py
```

3. Open your browser and navigate to:
```
http://localhost:5000
```

## Project Structure

```
print-job-scheduler/
├── app.py                 # Flask application (main backend)
├── queue.py               # Custom Queue data structure implementation
├── job.py                 # PrintJob class definition
├── templates/
│   └── index.html         # Main web interface
├── static/
│   ├── css/
│   │   └── style.css      # Modern styling
│   └── js/
│       └── main.js        # Frontend interactivity
├── data/
│   └── jobs.json          # Job persistence
└── requirements.txt        # Python dependencies
```

## API Endpoints

- `GET /` - Serve main page
- `POST /api/jobs` - Add new print job
- `GET /api/jobs` - Get all jobs in queue
- `DELETE /api/jobs/<id>` - Cancel specific job
- `POST /api/jobs/process` - Process next job (dequeue)
- `DELETE /api/jobs/clear` - Clear entire queue
- `GET /api/queue/status` - Get queue statistics
- `GET /api/jobs/history` - Get completed jobs history

## Usage

1. **Add a Print Job**: Fill in the document name and number of pages, then click "Add to Queue"
2. **Process Jobs**: Click "Process Next Job" to print the first job in the queue
3. **Cancel Jobs**: Click the ✕ button on any job card to cancel it
4. **Clear Queue**: Click "Clear Queue" to remove all pending jobs
5. **View Statistics**: Monitor queue metrics in the statistics dashboard
6. **View History**: Check recently completed jobs in the history section

## Queue Data Structure

The Queue class implements the following methods:
- `enqueue(item)` - Add item to rear of queue
- `dequeue()` - Remove and return item from front
- `peek()` - View front item without removing
- `is_empty()` - Check if queue is empty
- `size()` - Get number of items
- `display()` - Get all items as list
- `clear()` - Remove all items
- `remove_job(job_id)` - Remove specific job by ID

## Future Enhancements

- Priority queue implementation for urgent tasks
- Multiple printer support
- User authentication
- Print job scheduling (time-based)
- Job cost calculation
- WebSocket for real-time updates

## License

This project is created for educational purposes as part of a Data Structures course.

