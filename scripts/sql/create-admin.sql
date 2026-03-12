-- Example SQL to create/update an admin user with a bcrypt hash.
-- Generate hash in Node:
--   node -e "require('bcryptjs').hash('YourStrongPassword', 10).then(console.log)"

INSERT INTO users (name, email, password, role)
VALUES (
  'Admin User',
  'admin@example.com',
  '$2a$10$replace_with_real_bcrypt_hash',
  'admin'
)
ON CONFLICT (email) DO UPDATE
SET
  name = EXCLUDED.name,
  password = EXCLUDED.password,
  role = 'admin';

