# Server Monitoring and Protection System

Diploma project for monitoring server traffic and protecting against network attacks.

## Features
- Real-time traffic monitoring
- Automated IP blocking based on request frequency
- Web dashboard for administration
- Attack simulation tools

## Setup and Run
1.  **Install dependencies**:
    ```bash
    npm install
    # Note: If you encounter an error about autoprefixer, ensure it's installed:
    npm install -D autoprefixer
    ```

2.  **Run Development Server**:
    ```bash
    npm run dev
    ```

3.  **Open in Browser**:
    Visit [http://localhost:3000](http://localhost:3000)

## How it Works
-   The frontend polls `/api/status` every 2 seconds to get real-time stats.
-   The backend uses a local file `data/db.json` to store logs and blocked IP addresses.
-   **Protection Logic**: If an IP makes more than 100 requests per minute, it is automatically added to the blocklist.
-   You can manually unblock IPs from the dashboard.
