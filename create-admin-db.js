require('dotenv').config();
const dns = require('dns');

dns.setServers([
    '1.1.1.1', // Cloudflare DNS
    '8.8.8.8'  // Google DNS
]);

const mongoose = require('mongoose');
const Admin = require('./models/Admin');

const dbUri = process.env.MONGO_URI || 'mongodb://localhost:27017/attendance_bot';

async function createAdmin() {
  try {
    console.log('Connecting to MongoDB at:', dbUri);
    await mongoose.connect(dbUri);
    console.log('Connected to MongoDB successfully.');

    const email = 'admin@example.com';
    const existing = await Admin.findOne({ email });

    if (existing) {
      console.log(`Admin with email ${email} already exists.`);
      process.exit(0);
    }

    const admin = await Admin.create({
      name: 'Super Admin',
      email: email,
      password: 'password123',
      role: 'superadmin',
      isActive: true,
    });

    console.log('Admin user created successfully:');
    console.log('Email:', admin.email);
    console.log('Password: password123');
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin user:', error);
    process.exit(1);
  }
}

createAdmin();
