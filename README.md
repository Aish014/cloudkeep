# CloudKeep

CloudKeep is a simple cloud-based file storage dashboard built with Node.js, Express, and Amazon S3. It lets users upload, view, download, share, and delete files stored in a private S3 bucket.

## Features

- Upload up to 10 files at a time
- Maximum file size: 5 MB per file
- List files stored in Amazon S3
- Download files using secure pre-signed URLs
- Generate temporary share links
- Delete files from the S3 bucket
- Keeps AWS credentials private using a local `.env` file

## Tech Stack

- Node.js
- Express.js
- Amazon S3
- AWS SDK for JavaScript v3
- Multer
- HTML, CSS, and JavaScript

## Project Structure

```text
cloudkeep/
├── app.js              # Frontend functionality
├── index.html          # Dashboard page
├── style.css           # Dashboard styling
├── server.js           # Express server and S3 API routes
├── package.json        # Project dependencies and scripts
├── .env.example        # Environment-variable template
└── .gitignore          # Prevents secrets and dependencies from being uploaded
