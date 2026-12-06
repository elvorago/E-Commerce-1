-- ============ enums ============
CREATE TYPE public.app_role AS ENUM ('user','admin');
CREATE TYPE public.product_status AS ENUM ('active','draft','archived');
CREATE TYPE public.order_status AS ENUM ('pending','confirmed','processing','shipped','delivered','cancelled');
CREATE TYPE public.payment_status AS ENUM ('unpaid','paid','refunded','failed');

-- ============ shared helpers ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ============ profiles ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ roles ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin');
$$;

CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid() OR public.is_admin()) WITH CHECK (id = auth.uid() OR public.is_admin());
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_delete_admin" ON public.profiles FOR DELETE TO authenticated USING (public.is_admin());
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "roles_select_own" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone)
  VALUES (NEW.id, NEW.email,
          COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
          NEW.raw_user_meta_data->>'phone')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ categories ============
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  parent_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_categories_parent ON public.categories(parent_id);
GRANT SELECT ON public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories_public_read" ON public.categories FOR SELECT USING (true);
CREATE POLICY "categories_admin_write" ON public.categories FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ products ============
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  discount_price NUMERIC(10,2) CHECK (discount_price >= 0),
  stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sku TEXT NOT NULL UNIQUE,
  brand TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  status public.product_status NOT NULL DEFAULT 'active',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  rating NUMERIC(3,2) NOT NULL DEFAULT 0,
  review_count INT NOT NULL DEFAULT 0,
  sold_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_products_category ON public.products(category_id);
CREATE INDEX idx_products_status ON public.products(status);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products_public_read" ON public.products FOR SELECT USING (status = 'active' OR public.is_admin());
CREATE POLICY "products_admin_write" ON public.products FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_product_images_product ON public.product_images(product_id);
GRANT SELECT ON public.product_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "product_images_public_read" ON public.product_images FOR SELECT USING (true);
CREATE POLICY "product_images_admin_write" ON public.product_images FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ cart ============
CREATE TABLE public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT ALL ON public.cart_items TO service_role;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cart_own" ON public.cart_items FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER cart_items_updated_at BEFORE UPDATE ON public.cart_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ wishlist ============
CREATE TABLE public.wishlist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wishlist_items TO authenticated;
GRANT ALL ON public.wishlist_items TO service_role;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wishlist_own" ON public.wishlist_items FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ addresses ============
CREATE TABLE public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  line1 TEXT NOT NULL,
  line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;
GRANT ALL ON public.addresses TO service_role;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "addresses_own" ON public.addresses FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER addresses_updated_at BEFORE UPDATE ON public.addresses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ orders ============
CREATE SEQUENCE public.order_number_seq START 10001;
CREATE OR REPLACE FUNCTION public.next_order_number()
RETURNS TEXT LANGUAGE sql VOLATILE SET search_path = public AS $$
  SELECT 'ORD-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_number_seq')::text, 6, '0');
$$;

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE DEFAULT public.next_order_number(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status public.order_status NOT NULL DEFAULT 'pending',
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  shipping_address JSONB NOT NULL,
  billing_address JSONB,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount NUMERIC(10,2) NOT NULL DEFAULT 0,
  shipping_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  tax NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'cod',
  payment_status public.payment_status NOT NULL DEFAULT 'unpaid',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_orders_user ON public.orders(user_id);
CREATE INDEX idx_orders_status ON public.orders(status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "orders_select" ON public.orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "orders_insert_own" ON public.orders FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "orders_update" ON public.orders FOR UPDATE TO authenticated USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "orders_delete_admin" ON public.orders FOR DELETE TO authenticated USING (public.is_admin());
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_slug TEXT,
  sku TEXT,
  image_url TEXT,
  unit_price NUMERIC(10,2) NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_order_items_order ON public.order_items(order_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "order_items_select" ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())));
CREATE POLICY "order_items_insert" ON public.order_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()));
CREATE POLICY "order_items_admin_write" ON public.order_items FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ payments ============
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'cod',
  provider_reference TEXT,
  amount NUMERIC(10,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status public.payment_status NOT NULL DEFAULT 'unpaid',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payments_select" ON public.payments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())));
CREATE POLICY "payments_insert" ON public.payments FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()));
CREATE POLICY "payments_admin_write" ON public.payments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ reviews ============
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name TEXT,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT,
  body TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, user_id)
);
CREATE INDEX idx_reviews_product ON public.reviews(product_id);
GRANT SELECT ON public.reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviews_public_read" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "reviews_insert_own" ON public.reviews FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "reviews_update_own" ON public.reviews FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "reviews_delete" ON public.reviews FOR DELETE TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE TRIGGER reviews_updated_at BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.refresh_product_rating()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid UUID;
BEGIN
  pid := COALESCE(NEW.product_id, OLD.product_id);
  UPDATE public.products p SET
    rating = COALESCE((SELECT ROUND(AVG(r.rating)::numeric, 2) FROM public.reviews r WHERE r.product_id = pid), 0),
    review_count = (SELECT COUNT(*) FROM public.reviews r WHERE r.product_id = pid)
  WHERE p.id = pid;
  RETURN NULL;
END; $$;
CREATE TRIGGER reviews_refresh_rating AFTER INSERT OR UPDATE OR DELETE ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.refresh_product_rating();

-- ============ newsletter ============
CREATE TABLE public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT INSERT ON public.newsletter_subscribers TO anon;
GRANT SELECT, INSERT ON public.newsletter_subscribers TO authenticated;
GRANT ALL ON public.newsletter_subscribers TO service_role;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "newsletter_insert_any" ON public.newsletter_subscribers FOR INSERT WITH CHECK (true);
CREATE POLICY "newsletter_admin_read" ON public.newsletter_subscribers FOR SELECT TO authenticated USING (public.is_admin());

-- ============ seed categories ============
INSERT INTO public.categories (name, slug, description, image_url, sort_order) VALUES
  ('Electronics','electronics','Phones, laptops and accessories','/images/cat-electronics.jpg',1),
  ('Fashion','fashion','Clothing and footwear for everyone','/images/cat-fashion.jpg',2),
  ('Home & Kitchen','home-kitchen','Furniture, appliances and kitchenware','/images/cat-home.jpg',3),
  ('Beauty','beauty','Skincare, makeup and hair care','/images/cat-beauty.jpg',4);

INSERT INTO public.categories (name, slug, parent_id, sort_order)
SELECT s.name, s.slug, c.id, s.sort_order FROM (VALUES
  ('Mobiles','mobiles','electronics',1),
  ('Laptops','laptops','electronics',2),
  ('Accessories','accessories','electronics',3),
  ('Men','men','fashion',1),
  ('Women','women','fashion',2),
  ('Shoes','shoes','fashion',3),
  ('Furniture','furniture','home-kitchen',1),
  ('Appliances','appliances','home-kitchen',2),
  ('Kitchen Accessories','kitchen-accessories','home-kitchen',3),
  ('Skincare','skincare','beauty',1),
  ('Makeup','makeup','beauty',2),
  ('Hair Care','hair-care','beauty',3)
) AS s(name, slug, parent_slug, sort_order)
JOIN public.categories c ON c.slug = s.parent_slug;

-- ============ seed products ============
INSERT INTO public.products (name, slug, description, specs, price, discount_price, stock, sku, brand, category_id, is_featured, sold_count, rating, review_count)
SELECT p.name, p.slug, p.description, p.specs::jsonb, p.price, p.discount_price, p.stock, p.sku, p.brand, c.id, p.is_featured, p.sold_count, p.rating, p.review_count
FROM (VALUES
  ('Aurora X5 Smartphone','aurora-x5-smartphone','A 6.7-inch AMOLED flagship with a triple camera system, all-day battery and fast 65W charging.','{"Display":"6.7\" AMOLED 120Hz","Battery":"5000 mAh","Camera":"50MP + 12MP + 8MP","Storage":"256GB"}',54999,47999,42,'ELEC-MOB-001','Aurora','mobiles',true,320,4.60,18),
  ('Nova Lite 5G','nova-lite-5g','Lightweight 5G phone with a crisp display and two-day battery life.','{"Display":"6.4\" OLED","Battery":"4800 mAh","Camera":"48MP dual","Storage":"128GB"}',21999,18499,58,'ELEC-MOB-002','Nova',null,false,510,4.30,26),
  ('Zenbook Air 14','zenbook-air-14','Ultra-thin 14-inch laptop weighing just 1.1kg with a full-day battery.','{"CPU":"Core i7","RAM":"16GB","Storage":"512GB SSD","Screen":"14\" 2.8K"}',94999,86999,17,'ELEC-LAP-001','Zen',null,true,120,4.70,31),
  ('Forge Pro 16 Creator Laptop','forge-pro-16','A workstation-class laptop for creators, with a colour-accurate display and discrete graphics.','{"CPU":"Ryzen 9","RAM":"32GB","Storage":"1TB SSD","GPU":"RTX 4060"}',149999,139999,9,'ELEC-LAP-002','Forge',null,false,64,4.80,12),
  ('Echo Buds Pro','echo-buds-pro','Active noise cancelling earbuds with 32 hours of total playback.','{"ANC":"Yes","Battery":"8h + 24h case","Bluetooth":"5.3"}',7999,5499,120,'ELEC-ACC-001','Echo',null,true,890,4.40,54),
  ('60W Braided Fast Charger','60w-braided-charger','Compact GaN charger with a durable braided USB-C cable.','{"Output":"60W","Ports":"USB-C","Cable":"1.5m braided"}',2499,1799,200,'ELEC-ACC-002','Volt',null,false,430,4.20,21),
  ('Everyday Linen Shirt','everyday-linen-shirt','Breathable pure linen shirt with a relaxed fit, made for warm days.','{"Fabric":"100% linen","Fit":"Relaxed","Care":"Machine wash cold"}',3499,2299,75,'FASH-MEN-001','Loom',null,true,260,4.50,19),
  ('Structured Cotton Chinos','structured-cotton-chinos','Mid-rise stretch chinos that hold their shape all day.','{"Fabric":"98% cotton, 2% elastane","Fit":"Slim","Care":"Machine wash"}',2999,2199,90,'FASH-MEN-002','Loom',null,false,180,4.10,11),
  ('Flowy Midi Dress','flowy-midi-dress','A soft viscose midi dress with a tie waist and elegant drape.','{"Fabric":"Viscose","Length":"Midi","Care":"Hand wash"}',4299,3199,48,'FASH-WOM-001','Aster',null,true,210,4.60,23),
  ('Oversized Knit Cardigan','oversized-knit-cardigan','Chunky knit cardigan with dropped shoulders and deep pockets.','{"Fabric":"Cotton blend","Fit":"Oversized","Care":"Hand wash"}',3899,2999,36,'FASH-WOM-002','Aster',null,false,140,4.40,9),
  ('Cloudstep Running Shoes','cloudstep-running-shoes','Cushioned everyday runners with a breathable knit upper.','{"Drop":"8mm","Weight":"245g","Upper":"Engineered knit"}',6999,4999,64,'FASH-SHO-001','Stride',null,true,470,4.50,38),
  ('Heritage Leather Sneakers','heritage-leather-sneakers','Hand-finished full-grain leather sneakers with a cupsole.','{"Upper":"Full-grain leather","Sole":"Rubber cupsole"}',8999,7499,28,'FASH-SHO-002','Stride',null,false,95,4.70,14),
  ('Oakline Lounge Chair','oakline-lounge-chair','Solid oak frame lounge chair with a boucle seat.','{"Material":"Solid oak, boucle","Dimensions":"72 x 78 x 80 cm"}',24999,19999,12,'HOME-FUR-001','Oakline',null,true,58,4.60,8),
  ('Nordic Oak Coffee Table','nordic-oak-coffee-table','Minimal oak coffee table with a lower shelf.','{"Material":"Oak veneer","Dimensions":"110 x 55 x 42 cm"}',15999,12999,20,'HOME-FUR-002','Oakline',null,false,73,4.30,10),
  ('Precision Pour-Over Kettle','precision-kettle','Temperature-controlled gooseneck kettle for perfect pour-over coffee.','{"Capacity":"1L","Power":"1200W","Control":"Variable temperature"}',7499,5999,44,'HOME-APP-001','Brewly',null,true,265,4.70,27),
  ('Compact Air Fryer 4L','compact-air-fryer','A 4-litre air fryer with eight presets and a dishwasher-safe basket.','{"Capacity":"4L","Power":"1400W","Presets":"8"}',8999,6499,33,'HOME-APP-002','Brewly',null,false,310,4.40,22),
  ('Stoneware Bowl Set of 4','stoneware-bowl-set','Hand-glazed stoneware bowls, oven and dishwasher safe.','{"Pieces":"4","Material":"Stoneware","Diameter":"16cm"}',2999,2199,80,'HOME-KIT-001','Clayhaus',null,false,190,4.50,16),
  ('Damascus Chef Knife','damascus-chef-knife','A 20cm Damascus steel chef knife with a stabilised wood handle.','{"Blade":"20cm Damascus steel","Handle":"Stabilised wood","Hardness":"60 HRC"}',6499,4999,25,'HOME-KIT-002','Clayhaus',null,true,120,4.80,13),
  ('Hydra Glow Serum','hydra-glow-serum','A lightweight hyaluronic serum that plumps and hydrates.','{"Volume":"30ml","Key ingredient":"Hyaluronic acid","Skin type":"All"}',1899,1399,150,'BEAU-SKI-001','Lumen',null,true,720,4.60,63),
  ('Barrier Repair Moisturiser','barrier-repair-moisturiser','Ceramide-rich cream for dry and sensitive skin.','{"Volume":"50ml","Key ingredient":"Ceramides","Skin type":"Dry, sensitive"}',2199,1699,110,'BEAU-SKI-002','Lumen',null,false,410,4.50,34),
  ('Velvet Matte Lipstick','velvet-matte-lipstick','Long-wearing matte lipstick with a comfortable, non-drying finish.','{"Weight":"3.5g","Finish":"Matte","Wear":"8 hours"}',1299,899,180,'BEAU-MAK-001','Lumen',null,true,860,4.30,71),
  ('Featherlight Foundation','featherlight-foundation','A buildable medium-coverage foundation with a natural skin finish.','{"Volume":"30ml","Coverage":"Medium","Finish":"Natural"}',2499,1999,95,'BEAU-MAK-002','Lumen',null,false,330,4.20,29),
  ('Repair Argan Hair Oil','repair-argan-hair-oil','Non-greasy argan blend that smooths frizz and adds shine.','{"Volume":"100ml","Key ingredient":"Argan oil","Hair type":"All"}',1499,1099,130,'BEAU-HAI-001','Lumen',null,false,290,4.40,25),
  ('Nourish Shampoo & Conditioner Duo','nourish-hair-duo','Sulphate-free duo for soft, healthy hair.','{"Volume":"2 x 300ml","Sulphate free":"Yes","Hair type":"Normal to dry"}',2299,1799,88,'BEAU-HAI-002','Lumen',null,true,240,4.50,20)
) AS p(name, slug, description, specs, price, discount_price, stock, sku, brand, cat_slug, is_featured, sold_count, rating, review_count)
JOIN public.categories c ON c.slug = COALESCE(p.cat_slug,
  CASE
    WHEN p.sku LIKE 'ELEC-MOB%' THEN 'mobiles'
    WHEN p.sku LIKE 'ELEC-LAP%' THEN 'laptops'
    WHEN p.sku LIKE 'ELEC-ACC%' THEN 'accessories'
    WHEN p.sku LIKE 'FASH-MEN%' THEN 'men'
    WHEN p.sku LIKE 'FASH-WOM%' THEN 'women'
    WHEN p.sku LIKE 'FASH-SHO%' THEN 'shoes'
    WHEN p.sku LIKE 'HOME-FUR%' THEN 'furniture'
    WHEN p.sku LIKE 'HOME-APP%' THEN 'appliances'
    WHEN p.sku LIKE 'HOME-KIT%' THEN 'kitchen-accessories'
    WHEN p.sku LIKE 'BEAU-SKI%' THEN 'skincare'
    WHEN p.sku LIKE 'BEAU-MAK%' THEN 'makeup'
    ELSE 'hair-care'
  END);

INSERT INTO public.product_images (product_id, url, alt, sort_order)
SELECT p.id,
  CASE
    WHEN p.sku LIKE 'ELEC-MOB%' THEN '/images/p-mobiles.jpg'
    WHEN p.sku LIKE 'ELEC-LAP%' THEN '/images/p-laptops.jpg'
    WHEN p.sku LIKE 'ELEC-ACC%' THEN '/images/p-accessories.jpg'
    WHEN p.sku LIKE 'FASH-MEN%' THEN '/images/p-men.jpg'
    WHEN p.sku LIKE 'FASH-WOM%' THEN '/images/p-women.jpg'
    WHEN p.sku LIKE 'FASH-SHO%' THEN '/images/p-shoes.jpg'
    WHEN p.sku LIKE 'HOME-FUR%' THEN '/images/p-furniture.jpg'
    WHEN p.sku LIKE 'HOME-APP%' THEN '/images/p-appliances.jpg'
    WHEN p.sku LIKE 'HOME-KIT%' THEN '/images/p-kitchen.jpg'
    WHEN p.sku LIKE 'BEAU-SKI%' THEN '/images/p-skincare.jpg'
    WHEN p.sku LIKE 'BEAU-MAK%' THEN '/images/p-makeup.jpg'
    ELSE '/images/p-haircare.jpg'
  END,
  p.name, 0
FROM public.products p;

INSERT INTO public.product_images (product_id, url, alt, sort_order)
SELECT p.id,
  CASE
    WHEN p.sku LIKE 'ELEC%' THEN '/images/cat-electronics.jpg'
    WHEN p.sku LIKE 'FASH%' THEN '/images/cat-fashion.jpg'
    WHEN p.sku LIKE 'HOME%' THEN '/images/cat-home.jpg'
    ELSE '/images/cat-beauty.jpg'
  END,
  p.name || ' alternate view', 1
FROM public.products p;