-- カテゴリのシードデータ
INSERT OR IGNORE INTO categories (name, color) VALUES 
  ('和食', '#EF4444'),
  ('洋食', '#3B82F6'),
  ('中華', '#F59E0B'),
  ('イタリアン', '#10B981'),
  ('スイーツ', '#EC4899'),
  ('スープ', '#8B5CF6'),
  ('サラダ', '#14B8A6'),
  ('おつまみ', '#F97316');

-- タグのシードデータ
INSERT OR IGNORE INTO tags (name) VALUES 
  ('時短'),
  ('簡単'),
  ('ヘルシー'),
  ('節約'),
  ('おもてなし'),
  ('作り置き'),
  ('子供向け'),
  ('ベジタリアン');

-- サンプルレシピ1: 親子丼
INSERT OR IGNORE INTO recipes (title, description, source_name, servings, prep_time, cook_time, difficulty, is_favorite, notes)
VALUES (
  '簡単！絶品親子丼',
  'ふわふわ卵と鶏肉の旨みが絶妙な定番の親子丼。甘辛いだしが食欲をそそります。',
  'クックパッド',
  2,
  10,
  15,
  'easy',
  1,
  '卵は半熟が美味しい。火加減に注意！'
);

-- 親子丼の材料
INSERT OR IGNORE INTO ingredients (recipe_id, name, amount, unit, sort_order) VALUES 
  (1, '鶏もも肉', '200', 'g', 1),
  (1, '卵', '3', '個', 2),
  (1, '玉ねぎ', '1/2', '個', 3),
  (1, 'ご飯', '適量', '', 4),
  (1, '醤油', '大さじ2', '', 5),
  (1, 'みりん', '大さじ2', '', 6),
  (1, '砂糖', '小さじ1', '', 7),
  (1, 'だし', '150', 'ml', 8);

-- 親子丼の手順
INSERT OR IGNORE INTO steps (recipe_id, step_number, description) VALUES 
  (1, 1, '鶏肉を一口大に切り、玉ねぎは薄切りにする。'),
  (1, 2, 'フライパンにだし、醤油、みりん、砂糖を合わせて中火で熱し、玉ねぎを入れて炒める。'),
  (1, 3, '玉ねぎが透き通ったら鶏肉を加え、火が通るまで煮る。'),
  (1, 4, '溶き卵を回し入れ、半熟状態で火を止める。'),
  (1, 5, 'ご飯の上に盛り付けて完成。');

-- 親子丼のカテゴリとタグ
INSERT OR IGNORE INTO recipe_categories (recipe_id, category_id) VALUES (1, 1);
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag_id) VALUES (1, 1), (1, 2);

-- サンプルレシピ2: カルボナーラ
INSERT OR IGNORE INTO recipes (title, description, source_name, servings, prep_time, cook_time, difficulty, is_favorite, notes)
VALUES (
  '本格カルボナーラ',
  'クリームを使わない本格ローマ式カルボナーラ。卵とチーズだけで作る濃厚な一皿。',
  'イタリア料理サイト',
  2,
  5,
  20,
  'medium',
  1,
  '卵液は火を止めてから混ぜること！'
);

-- カルボナーラの材料
INSERT OR IGNORE INTO ingredients (recipe_id, name, amount, unit, sort_order) VALUES 
  (2, 'スパゲッティ', '200', 'g', 1),
  (2, 'パンチェッタ（またはベーコン）', '100', 'g', 2),
  (2, '卵黄', '3', '個', 3),
  (2, 'パルメザンチーズ', '50', 'g', 4),
  (2, '黒こしょう', '適量', '', 5),
  (2, '塩', '適量', '', 6);

-- カルボナーラの手順
INSERT OR IGNORE INTO steps (recipe_id, step_number, description) VALUES 
  (2, 1, '卵黄とパルメザンチーズを混ぜ合わせ、塩・黒こしょうで調味する。'),
  (2, 2, 'パンチェッタを炒め、脂が出たら火を弱める。'),
  (2, 3, 'スパゲッティを塩茹でし、茹で汁を少し取っておく。'),
  (2, 4, '茹でたパスタをパンチェッタのフライパンに入れ、火を止める。'),
  (2, 5, '卵液を加え、茹で汁で濃度を調整しながら素早く混ぜて完成。');

-- カルボナーラのカテゴリとタグ
INSERT OR IGNORE INTO recipe_categories (recipe_id, category_id) VALUES (2, 4);
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag_id) VALUES (2, 5);
