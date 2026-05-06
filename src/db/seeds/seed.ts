import bcrypt from 'bcryptjs'
import pool from '../../config/db'

const seed = async () => {
  const client = await pool.connect()
  try {
    console.log('🌱  Seeding database...')
    const hash = await bcrypt.hash('Admin@2024!', 12)

    await client.query(`
      INSERT INTO users (first_name, last_name, email, phone, password_hash, role, status)
      VALUES
        ('Admin',   'User',      'admin@netone.co.zw',   '+263776789012', $1, 'admin',    'active'),
        ('Chipo',   'Zvobgo',    'chipo@netone.co.zw',   '+263775678901', $1, 'sales',    'active'),
        ('Brian',   'Mutasa',    'brian@netone.co.zw',   '+263773456789', $1, 'engineer', 'active'),
        ('Farai',   'Ncube',     'farai@netone.co.zw',   '+263774567890', $1, 'engineer', 'active'),
        ('Tinashe', 'Moyo',      'tinashe@gmail.com',    '+263771234567', $1, 'client',   'active'),
        ('Rudo',    'Chikwanda', 'rudo@outlook.com',     '+263772345678', $1, 'client',   'active')
      ON CONFLICT (email) DO NOTHING
    `, [hash])
    console.log('  ✅  Users seeded')

    await client.query(`
      INSERT INTO assets (serial_number, device_type, device_model, purchase_date, warranty_expiry, status)
      VALUES
        ('NL15-2023-88241','Laptop','Neo Laptop 15 Pro','2023-06-15','2025-06-15','active'),
        ('NT10-2023-44192','Tablet','Neo Tablet 10',    '2023-09-01','2025-09-01','active'),
        ('NPS2-2024-11003','Phone', 'Neo Phone S2',     '2024-01-20','2026-01-20','active'),
        ('NL13-2022-55671','Laptop','Neo Laptop 13',    '2022-03-10','2024-03-10','expired'),
        ('NL15-2023-77543','Laptop','Neo Laptop 15 Pro','2023-08-22','2025-08-22','active')
      ON CONFLICT (serial_number) DO NOTHING
    `)
    console.log('  ✅  Assets seeded')

    await client.query(`
      INSERT INTO knowledge_base (title, device_type, category, steps) VALUES
        ('Laptop Overheating: 5-Step Checklist','Laptop','Overheating',
         '["Ensure vents are not blocked — place laptop on hard flat surface","Check Task Manager for CPU-heavy background processes","Clean fan vents with compressed air","Update BIOS and thermal drivers from NetOne support page","If issue persists, submit a support ticket"]'),
        ('Fix Wi-Fi Not Detected on Windows 11','Laptop','Wi-Fi Driver',
         '["Press Win+X → Device Manager → Network Adapters","Right-click → Update Driver → Search automatically","If no adapter shown: Action → Scan for hardware changes","Download NetOne Wi-Fi Driver Pack from support.netone.co.zw","Restart device after installation"]'),
        ('Improve Battery Life on Neo Phone','Phone','Battery Drain',
         '["Settings → Battery → Enable Battery Saver","Turn off always-on display and reduce screen brightness","Disable background app refresh for unused apps","Check battery health: Settings → Battery → Battery Health","If below 80% health contact NetOne for battery replacement"]'),
        ('Fix Touchscreen Not Responding','Tablet','Touch Screen Unresponsive',
         '["Restart the tablet — hold power button 10 seconds","Clean the screen with a dry microfibre cloth","Remove screen protector if present and test","Go to Settings → Accessibility → Touch Sensitivity and enable","If still unresponsive, submit a repair ticket"]')
      ON CONFLICT DO NOTHING
    `)
    console.log('  ✅  Knowledge base seeded')

    await client.query(`
      INSERT INTO announcements (tag, title, body, publish_date) VALUES
        ('Product Update','Neo Laptop 15 Pro — Firmware v2.1.3 Released',
         'Critical thermal management update for Neo Laptop 15 Pro models manufactured before September 2023. All affected units should update immediately via Windows Update.',
         CURRENT_DATE),
        ('Service Advisory','Extended Support Hours — December',
         'NetOne Care support hours extended to 8am–8pm Monday through Saturday throughout December.',
         CURRENT_DATE)
      ON CONFLICT DO NOTHING
    `)
    console.log('  ✅  Announcements seeded')

    console.log('\n✅  Seed complete!')
    console.log('   Default password for all users: Admin@2024!')
    console.log('   admin@netone.co.zw    → Admin')
    console.log('   chipo@netone.co.zw    → Sales')
    console.log('   brian@netone.co.zw    → Engineer')
    console.log('   tinashe@gmail.com     → Client')
  } catch (err: any) {
    console.error('❌  Seed failed:', err.message)
    process.exit(1)
  } finally {
    client.release()
    await pool.end()
  }
}

seed()
