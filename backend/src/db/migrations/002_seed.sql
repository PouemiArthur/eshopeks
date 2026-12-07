-- =========================================================
-- Seed data: admin user, categories, sample products
-- Password for admin@example.com is: Admin123!
-- (change this immediately in any real deployment)
-- =========================================================

INSERT INTO users (email, password_hash, full_name, role)
VALUES (
  'admin@example.com',
  '$2a$10$q0b3uHnfIa/uO2n3gHtwOOqheeg9HaIqMljvoaVnZlb6HaFcjuNJK',
  'Store Admin',
  'admin'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO categories (name, slug, description) VALUES
  ('Electronics', 'electronics', 'Phones, laptops, and gadgets'),
  ('Home & Kitchen', 'home-kitchen', 'Appliances and household goods'),
  ('Books', 'books', 'Fiction, non-fiction, and technical books'),
  ('Sports & Outdoors', 'sports-outdoors', 'Gear for an active lifestyle')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (category_id, name, slug, description, price_cents, stock, image_url, is_active)
SELECT c.id, p.name, p.slug, p.description, p.price_cents, p.stock, p.image_url, true
FROM (VALUES
  (1, 'Wireless Noise-Cancelling Headphones', 'wireless-noise-cancelling-headphones', 'Over-ear Bluetooth headphones with 30-hour battery life.', 14999, 50, 'https://picsum.photos/seed/headphones/600/600'),
  (1, '4K Ultra HD Smart Monitor 27"', '4k-ultra-hd-smart-monitor-27', 'Crisp 4K display with built-in streaming apps.', 32999, 25, 'https://picsum.photos/seed/monitor/600/600'),
  (1, 'Mechanical Keyboard - RGB', 'mechanical-keyboard-rgb', 'Hot-swappable mechanical keyboard with per-key RGB.', 8999, 80, 'https://picsum.photos/seed/keyboard/600/600'),
  (2, 'Stainless Steel French Press', 'stainless-steel-french-press', '34oz double-walled French press, keeps coffee hot longer.', 3499, 120, 'https://picsum.photos/seed/frenchpress/600/600'),
  (2, 'Non-Stick Cookware Set (10-piece)', 'non-stick-cookware-set-10-piece', 'Dishwasher-safe non-stick pots and pans set.', 12999, 40, 'https://picsum.photos/seed/cookware/600/600'),
  (3, 'The Pragmatic Programmer', 'the-pragmatic-programmer', 'Classic guide to software craftsmanship.', 3999, 200, 'https://picsum.photos/seed/pragprog/600/600'),
  (3, 'Designing Data-Intensive Applications', 'designing-data-intensive-applications', 'Deep dive into the architecture of modern data systems.', 4999, 150, 'https://picsum.photos/seed/ddia/600/600'),
  (4, 'Trail Running Shoes', 'trail-running-shoes', 'Lightweight shoes with aggressive grip for off-road runs.', 8999, 60, 'https://picsum.photos/seed/shoes/600/600'),
  (4, 'Insulated Camping Tent (2-Person)', 'insulated-camping-tent-2-person', 'Weatherproof tent, sets up in under 5 minutes.', 15999, 30, 'https://picsum.photos/seed/tent/600/600'),
  (1, 'Portable SSD 1TB', 'portable-ssd-1tb', 'USB-C portable SSD with 1050MB/s read speeds.', 10999, 100, 'https://picsum.photos/seed/ssd/600/600')
) AS p(cat_idx, name, slug, description, price_cents, stock, image_url)
JOIN categories c ON c.id = p.cat_idx
ON CONFLICT (slug) DO NOTHING;
