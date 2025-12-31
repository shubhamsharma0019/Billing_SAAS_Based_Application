const bcrypt = require('bcryptjs');
const pool = require('./config/database');

async function createSuperAdmin() {
  try {
    console.log('Starting super admin setup...');

    // Step 1: Add role column if it doesn't exist
    await pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user';
    `);
    console.log('✅ Role column added');

    // Step 2: Update existing users to have 'user' role
    await pool.query(`
      UPDATE users SET role = 'user' WHERE role IS NULL;
    `);
    console.log('✅ Existing users updated');

    // Step 3: Create index
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    `);
    console.log('✅ Index created');

    // Step 4: Check if super admin already exists
    const existingAdmin = await pool.query(
      "SELECT * FROM users WHERE email = 'admin@instakare.com'"
    );

    if (existingAdmin.rows.length > 0) {
      console.log('\n⚠️  Super Admin already exists!');
      console.log('Email: admin@instakare.com');
      console.log('If you forgot the password, update it in the database.');
      process.exit(0);
    }

    // Step 5: Hash password
    const password = 'SuperAdmin@123';
    const hashedPassword = await bcrypt.hash(password, 10);

    // Step 6: Create super admin
    const result = await pool.query(
      `INSERT INTO users (name, email, password, phone, unique_id, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, unique_id, role`,
      [
        'Super Admin',
        'admin@instakare.com',
        hashedPassword,
        '1234567890',
        'USER-SUPERADMIN-0001',
        'admin'
      ]
    );

    console.log('\n✅ Super Admin created successfully!');
    console.log('═══════════════════════════════════════');
    console.log('Email:    admin@instakare.com');
    console.log('Password: SuperAdmin@123');
    console.log('═══════════════════════════════════════');
    console.log('\n⚠️  IMPORTANT: Change the password after first login!\n');

  } catch (error) {
    console.error('❌ Error creating super admin:', error);
  } finally {
    process.exit();
  }
}

createSuperAdmin();