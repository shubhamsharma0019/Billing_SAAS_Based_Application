const bcrypt = require('bcryptjs');

async function generateHash() {
    // Change this to your desired password
    const password = 'admin123';
    
    console.log('Generating password hash...\n');
    console.log('Password:', password);
    
    // Generate hash with 10 salt rounds
    const hash = await bcrypt.hash(password, 10);
    
    console.log('Generated Hash:', hash);
    console.log('\n===========================================');
    console.log('Copy the hash above and update your schema.sql');
    console.log('Replace the password in the INSERT statement:');
    console.log('===========================================\n');
    console.log(`INSERT INTO users (name, email, password, role)`);
    console.log(`VALUES ('Admin User', 'admin@instakare.com', '${hash}', 'admin');`);
    console.log('\n===========================================');
}

// Run the function
generateHash().catch(err => {
    console.error('Error generating hash:', err);
});