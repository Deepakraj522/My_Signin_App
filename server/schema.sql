-- Create database if not exists
CREATE DATABASE IF NOT EXISTS signin_db;

-- Use the database
USE signin_db;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert a test user (for testing purposes only - use hashed passwords in production)
INSERT INTO users (username, password) VALUES ('testuser', 'testpassword');
