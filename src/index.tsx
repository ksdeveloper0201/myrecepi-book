import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import recipesRoute from './routes/recipes'
import categoriesRoute from './routes/categories'
import tagsRoute from './routes/tags'

type Bindings = {
  DB: D1Database
}

const app = new Hono<{ Bindings: Bindings }>()

// CORS設定
app.use('/api/*', cors())

// APIルート
app.route('/api/recipes', recipesRoute)
app.route('/api/categories', categoriesRoute)
app.route('/api/tags', tagsRoute)

// 静的ファイル
app.use('/static/*', serveStatic({ root: './' }))

// フロントエンドHTML
app.get('*', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>マイレシピブック 📖</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500;600;700&display=swap');
    * { font-family: 'Noto Sans JP', sans-serif; }
    
    .recipe-card { transition: all 0.3s ease; }
    .recipe-card:hover { transform: translateY(-4px); }
    
    .difficulty-easy { background: #d1fae5; color: #059669; }
    .difficulty-medium { background: #fef3c7; color: #d97706; }
    .difficulty-hard { background: #fee2e2; color: #dc2626; }
    
    .modal-overlay {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.6);
      z-index: 50;
      display: flex; align-items: center; justify-content: center;
      padding: 1rem;
    }
    .modal-content {
      background: white;
      border-radius: 1.5rem;
      max-width: 800px;
      width: 100%;
      max-height: 90vh;
      overflow-y: auto;
    }
    
    .sidebar {
      width: 260px;
      min-width: 260px;
      height: 100vh;
      position: sticky;
      top: 0;
      overflow-y: auto;
    }
    
    .tag-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 10px;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 500;
    }
    
    .btn-primary {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 0.6rem 1.5rem;
      border-radius: 0.75rem;
      font-weight: 600;
      transition: all 0.2s;
      cursor: pointer;
      border: none;
    }
    .btn-primary:hover { opacity: 0.9; transform: translateY(-1px); }

    .btn-secondary {
      background: #f3f4f6;
      color: #374151;
      padding: 0.6rem 1.5rem;
      border-radius: 0.75rem;
      font-weight: 600;
      transition: all 0.2s;
      cursor: pointer;
      border: none;
    }
    .btn-secondary:hover { background: #e5e7eb; }

    .input-field {
      width: 100%;
      border: 1.5px solid #e5e7eb;
      border-radius: 0.75rem;
      padding: 0.6rem 1rem;
      font-size: 0.95rem;
      transition: border-color 0.2s;
      outline: none;
    }
    .input-field:focus { border-color: #667eea; box-shadow: 0 0 0 3px rgba(102,126,234,0.15); }
    
    .hero-gradient {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .fab {
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      width: 3.5rem;
      height: 3.5rem;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(102,126,234,0.4);
      z-index: 40;
      transition: all 0.2s;
    }
    .fab:hover { transform: scale(1.1); }

    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: #f1f5f9; }
    ::-webkit-scrollbar-thumb { background: #c7d2fe; border-radius: 3px; }

    .ingredient-row, .step-row { display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem; }
    
    .fade-in { animation: fadeIn 0.3s ease; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

    .toast {
      position: fixed;
      bottom: 2rem;
      left: 50%;
      transform: translateX(-50%);
      background: #1f2937;
      color: white;
      padding: 0.75rem 1.5rem;
      border-radius: 0.75rem;
      z-index: 100;
      font-size: 0.875rem;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    }
  </style>
</head>
<body class="bg-gray-50 min-h-screen">

<!-- ヘッダー -->
<header class="hero-gradient text-white shadow-lg sticky top-0 z-30">
  <div class="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
    <div class="flex items-center gap-3">
      <span class="text-3xl">📖</span>
      <div>
        <h1 class="text-xl font-bold">マイレシピブック</h1>
        <p class="text-purple-200 text-xs">お気に入りのレシピを保存・管理</p>
      </div>
    </div>
    <div class="flex items-center gap-3">
      <div class="relative">
        <input type="text" id="searchInput" placeholder="レシピを検索..." 
          class="pl-10 pr-4 py-2 rounded-xl text-gray-800 text-sm w-52 focus:outline-none focus:ring-2 focus:ring-purple-300"
          oninput="debounceSearch(this.value)">
        <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
      </div>
      <button onclick="openAddModal()" class="bg-white text-purple-700 font-bold px-4 py-2 rounded-xl text-sm hover:bg-purple-50 transition">
        <i class="fas fa-plus mr-1"></i>新しいレシピ
      </button>
    </div>
  </div>
</header>

<div class="max-w-7xl mx-auto flex gap-0">

  <!-- サイドバー -->
  <aside class="sidebar bg-white border-r border-gray-100 px-4 py-6 hidden lg:block">
    
    <!-- フィルター -->
    <div class="mb-6">
      <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">フィルター</h3>
      <nav class="space-y-1">
        <button onclick="setFilter('all')" id="filter-all" 
          class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition filter-btn active-filter">
          <i class="fas fa-th-large w-4 text-center"></i>すべてのレシピ
          <span id="count-all" class="ml-auto text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">0</span>
        </button>
        <button onclick="setFilter('favorite')" id="filter-favorite"
          class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition filter-btn text-gray-600 hover:bg-gray-50">
          <i class="fas fa-heart w-4 text-center text-red-400"></i>お気に入り
          <span id="count-fav" class="ml-auto text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">0</span>
        </button>
      </nav>
    </div>

    <!-- カテゴリ -->
    <div class="mb-6">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider">カテゴリ</h3>
        <button onclick="openCategoryModal()" class="text-purple-500 hover:text-purple-700 text-xs">
          <i class="fas fa-plus"></i>
        </button>
      </div>
      <div id="categoryList" class="space-y-1"></div>
    </div>

    <!-- タグ -->
    <div class="mb-6">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider">タグ</h3>
        <button onclick="openTagModal()" class="text-purple-500 hover:text-purple-700 text-xs">
          <i class="fas fa-plus"></i>
        </button>
      </div>
      <div id="tagList" class="flex flex-wrap gap-2"></div>
    </div>

    <!-- ソート -->
    <div>
      <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">並び順</h3>
      <select id="sortSelect" onchange="applySort(this.value)"
        class="w-full input-field text-sm">
        <option value="created_at">登録日が新しい順</option>
        <option value="title">タイトル順</option>
        <option value="difficulty">難易度順</option>
      </select>
    </div>
  </aside>

  <!-- メインコンテンツ -->
  <main class="flex-1 p-6">
    
    <!-- レシピカード一覧 -->
    <div id="recipeGrid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"></div>
    
    <!-- 空状態 -->
    <div id="emptyState" class="hidden text-center py-24">
      <div class="text-7xl mb-6">🍽️</div>
      <h3 class="text-2xl font-bold text-gray-400 mb-2">レシピがありません</h3>
      <p class="text-gray-400 mb-6">「新しいレシピ」ボタンからレシピを追加してみましょう</p>
      <button onclick="openAddModal()" class="btn-primary">
        <i class="fas fa-plus mr-2"></i>最初のレシピを追加
      </button>
    </div>

    <!-- ローディング -->
    <div id="loadingState" class="text-center py-24">
      <div class="text-5xl mb-4 animate-spin">⚙️</div>
      <p class="text-gray-400">読み込み中...</p>
    </div>
  </main>
</div>

<!-- FAB -->
<button onclick="openAddModal()" class="fab hero-gradient lg:hidden">
  <i class="fas fa-plus text-white"></i>
</button>

<!-- ===== モーダル: レシピ追加/編集 ===== -->
<div id="recipeModal" class="modal-overlay hidden" onclick="handleModalClick(event)">
  <div class="modal-content" onclick="event.stopPropagation()">
    <div class="p-6 border-b border-gray-100 flex items-center justify-between">
      <h2 id="modalTitle" class="text-xl font-bold text-gray-800">新しいレシピを追加</h2>
      <button onclick="closeRecipeModal()" class="text-gray-400 hover:text-gray-600 text-xl">
        <i class="fas fa-times"></i>
      </button>
    </div>
    
    <form id="recipeForm" class="p-6 space-y-5">
      <input type="hidden" id="editingId">
      
      <!-- タイトル -->
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-1">
          レシピ名 <span class="text-red-500">*</span>
        </label>
        <input type="text" id="formTitle" class="input-field" placeholder="例: 簡単！絶品親子丼" required>
      </div>

      <!-- 説明 -->
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-1">説明・メモ</label>
        <textarea id="formDescription" class="input-field" rows="2" 
          placeholder="レシピの特徴や感想など"></textarea>
      </div>

      <!-- ソース -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1">参照サイト名</label>
          <input type="text" id="formSourceName" class="input-field" placeholder="クックパッド、etc.">
        </div>
        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1">URL</label>
          <input type="url" id="formSourceUrl" class="input-field" placeholder="https://...">
        </div>
      </div>

      <!-- 画像URL -->
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-1">
          <i class="fas fa-image mr-1 text-gray-400"></i>画像URL（任意）
        </label>
        <input type="url" id="formImageUrl" class="input-field" 
          placeholder="https://... (料理の画像URL)" 
          oninput="previewImage(this.value)">
        <div id="imagePreview" class="mt-2 hidden">
          <img id="previewImg" class="w-full h-40 object-cover rounded-xl" alt="プレビュー">
        </div>
      </div>

      <!-- 基本情報 -->
      <div class="grid grid-cols-4 gap-3">
        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1">人数</label>
          <input type="number" id="formServings" class="input-field" value="2" min="1" max="20">
        </div>
        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1">準備(分)</label>
          <input type="number" id="formPrepTime" class="input-field" value="10" min="0">
        </div>
        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1">調理(分)</label>
          <input type="number" id="formCookTime" class="input-field" value="20" min="0">
        </div>
        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1">難易度</label>
          <select id="formDifficulty" class="input-field">
            <option value="easy">簡単</option>
            <option value="medium" selected>普通</option>
            <option value="hard">難しい</option>
          </select>
        </div>
      </div>

      <!-- カテゴリ -->
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">カテゴリ</label>
        <div id="formCategoryList" class="flex flex-wrap gap-2"></div>
      </div>

      <!-- タグ -->
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">タグ</label>
        <div id="formTagList" class="flex flex-wrap gap-2"></div>
      </div>

      <!-- 材料 -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="text-sm font-semibold text-gray-700">材料</label>
          <button type="button" onclick="addIngredient()" 
            class="text-purple-600 hover:text-purple-800 text-sm font-medium">
            <i class="fas fa-plus mr-1"></i>追加
          </button>
        </div>
        <div id="ingredientsList" class="space-y-2"></div>
      </div>

      <!-- 手順 -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="text-sm font-semibold text-gray-700">作り方</label>
          <button type="button" onclick="addStep()" 
            class="text-purple-600 hover:text-purple-800 text-sm font-medium">
            <i class="fas fa-plus mr-1"></i>追加
          </button>
        </div>
        <div id="stepsList" class="space-y-2"></div>
      </div>

      <!-- 個人メモ -->
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-1">
          <i class="fas fa-sticky-note mr-1 text-yellow-500"></i>個人メモ・コツ
        </label>
        <textarea id="formNotes" class="input-field" rows="2" 
          placeholder="自分だけのメモやコツを書き留めておこう"></textarea>
      </div>

      <div class="flex gap-3 pt-2">
        <button type="submit" class="btn-primary flex-1">
          <i class="fas fa-save mr-2"></i>保存する
        </button>
        <button type="button" onclick="closeRecipeModal()" class="btn-secondary">
          キャンセル
        </button>
      </div>
    </form>
  </div>
</div>

<!-- ===== モーダル: レシピ詳細 ===== -->
<div id="detailModal" class="modal-overlay hidden" onclick="handleDetailModalClick(event)">
  <div class="modal-content" onclick="event.stopPropagation()">
    <div id="detailContent"></div>
  </div>
</div>

<!-- ===== モーダル: カテゴリ追加 ===== -->
<div id="categoryModal" class="modal-overlay hidden" onclick="closeCategoryModal()">
  <div class="bg-white rounded-2xl p-6 w-full max-w-sm" onclick="event.stopPropagation()">
    <h3 class="text-lg font-bold mb-4">カテゴリを追加</h3>
    <input type="text" id="newCategoryName" class="input-field mb-3" placeholder="カテゴリ名">
    <div class="mb-3">
      <label class="text-sm font-medium text-gray-600 mb-2 block">カラー</label>
      <div class="flex gap-2 flex-wrap">
        ${['#EF4444','#F97316','#F59E0B','#10B981','#3B82F6','#6366F1','#8B5CF6','#EC4899','#14B8A6','#64748B'].map(c => 
          `<button type="button" onclick="selectColor('${c}')" data-color="${c}" 
            class="color-btn w-8 h-8 rounded-full border-2 border-transparent hover:scale-110 transition"
            style="background:${c}"></button>`
        ).join('')}
      </div>
      <input type="hidden" id="newCategoryColor" value="#4F46E5">
    </div>
    <div class="flex gap-2">
      <button onclick="saveCategory()" class="btn-primary flex-1">追加</button>
      <button onclick="closeCategoryModal()" class="btn-secondary">キャンセル</button>
    </div>
  </div>
</div>

<!-- ===== モーダル: タグ追加 ===== -->
<div id="tagModal" class="modal-overlay hidden" onclick="closeTagModal()">
  <div class="bg-white rounded-2xl p-6 w-full max-w-sm" onclick="event.stopPropagation()">
    <h3 class="text-lg font-bold mb-4">タグを追加</h3>
    <input type="text" id="newTagName" class="input-field mb-4" placeholder="タグ名（例: 時短）">
    <div class="flex gap-2">
      <button onclick="saveTag()" class="btn-primary flex-1">追加</button>
      <button onclick="closeTagModal()" class="btn-secondary">キャンセル</button>
    </div>
  </div>
</div>

<!-- トースト通知 -->
<div id="toast" class="toast hidden"></div>

<script>
// ===== グローバル状態 =====
let allRecipes = [];
let categories = [];
let tags = [];
let currentFilter = 'all';
let currentCategory = null;
let currentTag = null;
let currentSort = 'created_at';
let searchQuery = '';
let searchTimer = null;
let selectedCategoryIds = [];
let selectedTagIds = [];

// ===== 初期化 =====
async function init() {
  await Promise.all([loadCategories(), loadTags()]);
  await loadRecipes();
  hideLoading();
}

// ===== トースト =====
function showToast(msg, duration = 2500) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), duration);
}

// ===== ローディング =====
function hideLoading() {
  document.getElementById('loadingState').classList.add('hidden');
}

// ===== API =====
async function api(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch('/api' + path, opts);
  return res.json();
}

// ===== カテゴリ読み込み =====
async function loadCategories() {
  const data = await api('GET', '/categories');
  categories = data.data || [];
  renderCategoryList();
  renderFormCategories();
}

function renderCategoryList() {
  const el = document.getElementById('categoryList');
  el.innerHTML = categories.map(c => \`
    <button onclick="setCategory(\${c.id})" id="cat-\${c.id}"
      class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition filter-btn text-gray-600 hover:bg-gray-50">
      <span class="w-3 h-3 rounded-full flex-shrink-0" style="background:\${c.color}"></span>
      <span class="flex-1 text-left">\${c.name}</span>
      <span class="text-xs text-gray-400">\${c.recipe_count || 0}</span>
    </button>
  \`).join('');
}

function renderFormCategories() {
  const el = document.getElementById('formCategoryList');
  if (!el) return;
  el.innerHTML = categories.map(c => \`
    <button type="button" onclick="toggleCategory(\${c.id})" data-catid="\${c.id}"
      class="cat-chip px-3 py-1.5 rounded-xl text-sm font-medium border-2 border-transparent transition"
      style="background: \${hexToRgba(c.color, 0.1)}; color: \${c.color}">
      \${c.name}
    </button>
  \`).join('');
  // 選択状態を反映
  selectedCategoryIds.forEach(id => updateCatChip(id, true));
}

// ===== タグ読み込み =====
async function loadTags() {
  const data = await api('GET', '/tags');
  tags = data.data || [];
  renderTagList();
  renderFormTags();
}

function renderTagList() {
  const el = document.getElementById('tagList');
  el.innerHTML = tags.map(t => \`
    <button onclick="setTag(\${t.id})" data-tagid="\${t.id}"
      class="tag-pill border border-gray-200 text-gray-600 hover:bg-gray-100 transition cursor-pointer tag-filter-btn">
      #\${t.name}
      <span class="ml-1 text-gray-400 text-xs">\${t.recipe_count || 0}</span>
    </button>
  \`).join('');
}

function renderFormTags() {
  const el = document.getElementById('formTagList');
  if (!el) return;
  el.innerHTML = tags.map(t => \`
    <button type="button" onclick="toggleTag(\${t.id})" data-tagid="\${t.id}"
      class="tag-chip px-3 py-1.5 rounded-full text-sm border-2 border-gray-200 text-gray-600 transition">
      #\${t.name}
    </button>
  \`).join('');
  selectedTagIds.forEach(id => updateTagChip(id, true));
}

// ===== レシピ読み込み =====
async function loadRecipes() {
  const params = new URLSearchParams();
  if (searchQuery) params.set('search', searchQuery);
  if (currentFilter === 'favorite') params.set('favorite', '1');
  if (currentCategory) params.set('category', currentCategory);
  if (currentTag) params.set('tag', currentTag);
  params.set('sort', currentSort);

  const data = await api('GET', '/recipes?' + params.toString());
  allRecipes = data.data || [];
  
  renderRecipes();
  updateCounts();
}

function renderRecipes() {
  const grid = document.getElementById('recipeGrid');
  const empty = document.getElementById('emptyState');
  
  if (allRecipes.length === 0) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  
  empty.classList.add('hidden');
  grid.innerHTML = allRecipes.map(r => renderRecipeCard(r)).join('');
}

function renderRecipeCard(r) {
  const totalTime = (r.prep_time || 0) + (r.cook_time || 0);
  const diffLabel = { easy: '簡単', medium: '普通', hard: '難しい' }[r.difficulty] || '';
  const diffClass = 'difficulty-' + (r.difficulty || 'medium');
  const cats = r.categories || [];
  const tags = r.tags || [];
  
  return \`
    <article class="recipe-card bg-white rounded-2xl shadow-sm hover:shadow-md overflow-hidden cursor-pointer fade-in"
      onclick="openDetail(\${r.id})">
      \${r.image_url ? \`
        <div class="relative h-44 overflow-hidden">
          <img src="\${r.image_url}" alt="\${r.title}" class="w-full h-full object-cover" 
            onerror="this.parentElement.innerHTML='<div class=\\"h-44 bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center text-5xl\\">🍽️</div>'">
          <button onclick="event.stopPropagation();toggleFavorite(\${r.id})" 
            class="absolute top-3 right-3 w-9 h-9 bg-white rounded-full flex items-center justify-center shadow-md hover:scale-110 transition">
            <i class="fas fa-heart \${r.is_favorite ? 'text-red-500' : 'text-gray-300'}"></i>
          </button>
        </div>
      \` : \`
        <div class="relative h-32 bg-gradient-to-br from-purple-50 to-pink-50 flex items-center justify-center">
          <span class="text-5xl">\${getCategoryEmoji(cats)}</span>
          <button onclick="event.stopPropagation();toggleFavorite(\${r.id})" 
            class="absolute top-3 right-3 w-9 h-9 bg-white rounded-full flex items-center justify-center shadow-md hover:scale-110 transition">
            <i class="fas fa-heart \${r.is_favorite ? 'text-red-500' : 'text-gray-300'}"></i>
          </button>
        </div>
      \`}
      <div class="p-4">
        <div class="flex items-start justify-between gap-2 mb-2">
          <h3 class="font-bold text-gray-800 text-base leading-tight line-clamp-2">\${r.title}</h3>
          <span class="tag-pill \${diffClass} flex-shrink-0">\${diffLabel}</span>
        </div>
        
        \${r.description ? \`<p class="text-gray-500 text-sm line-clamp-2 mb-3">\${r.description}</p>\` : ''}
        
        <div class="flex items-center gap-3 text-xs text-gray-400 mb-3">
          \${totalTime > 0 ? \`<span><i class="fas fa-clock mr-1"></i>\${totalTime}分</span>\` : ''}
          \${r.servings ? \`<span><i class="fas fa-users mr-1"></i>\${r.servings}人分</span>\` : ''}
          \${r.source_name ? \`<span class="truncate"><i class="fas fa-link mr-1"></i>\${r.source_name}</span>\` : ''}
        </div>
        
        \${cats.length > 0 ? \`
          <div class="flex flex-wrap gap-1.5">
            \${cats.map(c => \`<span class="tag-pill" style="background:\${hexToRgba(c.color, 0.12)};color:\${c.color}">\${c.name}</span>\`).join('')}
            \${tags.slice(0,2).map(t => \`<span class="tag-pill bg-gray-100 text-gray-500">#\${t}</span>\`).join('')}
          </div>
        \` : ''}
      </div>
    </article>
  \`;
}

function getCategoryEmoji(cats) {
  if (!cats.length) return '🍽️';
  const emojiMap = {
    '和食': '🍱', '洋食': '🍖', '中華': '🥢', 'イタリアン': '🍝',
    'スイーツ': '🍰', 'スープ': '🍲', 'サラダ': '🥗', 'おつまみ': '🍻'
  };
  return emojiMap[cats[0].name] || '🍽️';
}

// ===== フィルター =====
function setFilter(type) {
  currentFilter = type;
  currentCategory = null;
  currentTag = null;
  updateFilterUI();
  loadRecipes();
}

function setCategory(id) {
  currentFilter = 'category';
  currentCategory = id;
  currentTag = null;
  updateFilterUI();
  loadRecipes();
}

function setTag(id) {
  currentFilter = 'tag';
  currentTag = id;
  currentCategory = null;
  updateFilterUI();
  loadRecipes();
}

function updateFilterUI() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active-filter', 'bg-purple-50', 'text-purple-700', 'font-bold');
    btn.classList.add('text-gray-600');
  });
  
  if (currentFilter === 'all') {
    document.getElementById('filter-all')?.classList.add('active-filter');
  } else if (currentFilter === 'favorite') {
    document.getElementById('filter-favorite')?.classList.add('active-filter');
  } else if (currentFilter === 'category' && currentCategory) {
    document.getElementById(\`cat-\${currentCategory}\`)?.classList.add('active-filter');
  }
}

function applySort(val) {
  currentSort = val;
  loadRecipes();
}

function debounceSearch(val) {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    searchQuery = val;
    loadRecipes();
  }, 400);
}

async function updateCounts() {
  // 全件数・お気に入り数
  const allData = await api('GET', '/recipes');
  const favData = await api('GET', '/recipes?favorite=1');
  document.getElementById('count-all').textContent = allData.data?.length || 0;
  document.getElementById('count-fav').textContent = favData.data?.length || 0;
}

// ===== お気に入りトグル =====
async function toggleFavorite(id) {
  const data = await api('PATCH', \`/recipes/\${id}/favorite\`);
  if (data.success) {
    showToast(data.data.is_favorite ? '❤️ お気に入りに追加しました' : '💔 お気に入りを解除しました');
    await loadRecipes();
  }
}

// ===== 詳細モーダル =====
async function openDetail(id) {
  const data = await api('GET', \`/recipes/\${id}\`);
  if (!data.success) return;
  const r = data.data;
  
  document.getElementById('detailContent').innerHTML = renderDetailContent(r);
  document.getElementById('detailModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function renderDetailContent(r) {
  const totalTime = (r.prep_time || 0) + (r.cook_time || 0);
  const diffLabel = { easy: '簡単', medium: '普通', hard: '難しい' }[r.difficulty] || '';
  const diffClass = 'difficulty-' + (r.difficulty || 'medium');
  
  return \`
    \${r.image_url ? \`
      <div class="relative h-60 overflow-hidden rounded-t-2xl">
        <img src="\${r.image_url}" alt="\${r.title}" class="w-full h-full object-cover"
          onerror="this.parentElement.style.display='none'">
        <div class="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
      </div>
    \` : ''}
    
    <div class="p-6">
      <div class="flex items-start justify-between gap-4 mb-4">
        <h2 class="text-2xl font-bold text-gray-800 flex-1">\${r.title}</h2>
        <div class="flex gap-2 flex-shrink-0">
          <button onclick="toggleFavoriteDetail(\${r.id})" id="detail-fav-btn"
            class="w-10 h-10 rounded-full flex items-center justify-center border-2 \${r.is_favorite ? 'border-red-400 bg-red-50' : 'border-gray-200'} transition hover:scale-110">
            <i class="fas fa-heart \${r.is_favorite ? 'text-red-500' : 'text-gray-300'}"></i>
          </button>
          <button onclick="editRecipe(\${r.id})"
            class="w-10 h-10 rounded-full flex items-center justify-center border-2 border-purple-200 bg-purple-50 hover:scale-110 transition">
            <i class="fas fa-edit text-purple-500"></i>
          </button>
          <button onclick="deleteRecipe(\${r.id})"
            class="w-10 h-10 rounded-full flex items-center justify-center border-2 border-red-200 bg-red-50 hover:scale-110 transition">
            <i class="fas fa-trash text-red-500"></i>
          </button>
          <button onclick="closeDetailModal()"
            class="w-10 h-10 rounded-full flex items-center justify-center border-2 border-gray-200 hover:scale-110 transition">
            <i class="fas fa-times text-gray-400"></i>
          </button>
        </div>
      </div>
      
      \${r.description ? \`<p class="text-gray-600 mb-4">\${r.description}</p>\` : ''}
      
      <!-- 基本情報 -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div class="bg-purple-50 rounded-xl p-3 text-center">
          <div class="text-purple-600 font-bold text-lg">\${totalTime > 0 ? totalTime + '分' : '-'}</div>
          <div class="text-gray-500 text-xs">合計時間</div>
        </div>
        <div class="bg-blue-50 rounded-xl p-3 text-center">
          <div class="text-blue-600 font-bold text-lg">\${r.servings || '-'}人分</div>
          <div class="text-gray-500 text-xs">分量</div>
        </div>
        <div class="bg-gray-50 rounded-xl p-3 text-center col-span-2">
          <span class="tag-pill \${diffClass} text-sm">\${diffLabel}</span>
          <div class="text-gray-500 text-xs mt-1">難易度</div>
        </div>
      </div>
      
      <!-- カテゴリ・タグ -->
      \${r.categories.length > 0 || r.tags.length > 0 ? \`
        <div class="flex flex-wrap gap-2 mb-5">
          \${r.categories.map(c => \`<span class="tag-pill" style="background:\${hexToRgba(c.color,0.12)};color:\${c.color}">\${c.name}</span>\`).join('')}
          \${r.tags.map(t => \`<span class="tag-pill bg-gray-100 text-gray-600">#\${t.name}</span>\`).join('')}
        </div>
      \` : ''}
      
      <!-- ソース -->
      \${r.source_name || r.source_url ? \`
        <div class="bg-blue-50 rounded-xl p-3 mb-5 flex items-center gap-2">
          <i class="fas fa-external-link-alt text-blue-500"></i>
          <div>
            \${r.source_name ? \`<span class="text-sm font-medium text-blue-700">\${r.source_name}</span>\` : ''}
            \${r.source_url ? \`<a href="\${r.source_url}" target="_blank" class="text-blue-500 text-sm hover:underline block truncate">\${r.source_url}</a>\` : ''}
          </div>
        </div>
      \` : ''}
      
      <!-- 材料 -->
      \${r.ingredients.length > 0 ? \`
        <div class="mb-5">
          <h3 class="font-bold text-gray-700 mb-3 flex items-center gap-2">
            <i class="fas fa-list text-purple-500"></i>材料（\${r.servings || 2}人分）
          </h3>
          <div class="bg-amber-50 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
            \${r.ingredients.map(ing => \`
              <div class="flex items-center gap-2 text-sm">
                <span class="w-2 h-2 bg-amber-400 rounded-full flex-shrink-0"></span>
                <span class="text-gray-700 flex-1">\${ing.name}</span>
                <span class="text-gray-500 font-medium">\${ing.amount || ''} \${ing.unit || ''}</span>
              </div>
            \`).join('')}
          </div>
        </div>
      \` : ''}
      
      <!-- 手順 -->
      \${r.steps.length > 0 ? \`
        <div class="mb-5">
          <h3 class="font-bold text-gray-700 mb-3 flex items-center gap-2">
            <i class="fas fa-tasks text-purple-500"></i>作り方
          </h3>
          <ol class="space-y-3">
            \${r.steps.map(s => \`
              <li class="flex gap-3">
                <span class="flex-shrink-0 w-7 h-7 bg-purple-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                  \${s.step_number}
                </span>
                <p class="text-gray-700 text-sm leading-relaxed pt-0.5">\${s.description}</p>
              </li>
            \`).join('')}
          </ol>
        </div>
      \` : ''}
      
      <!-- 個人メモ -->
      \${r.notes ? \`
        <div class="bg-yellow-50 border-l-4 border-yellow-400 rounded-xl p-4">
          <div class="flex items-center gap-2 font-bold text-yellow-700 mb-1">
            <i class="fas fa-sticky-note"></i>個人メモ
          </div>
          <p class="text-gray-700 text-sm">\${r.notes}</p>
        </div>
      \` : ''}
    </div>
  \`;
}

async function toggleFavoriteDetail(id) {
  const data = await api('PATCH', \`/recipes/\${id}/favorite\`);
  if (data.success) {
    showToast(data.data.is_favorite ? '❤️ お気に入りに追加' : '💔 お気に入りを解除');
    await loadRecipes();
    // 詳細を再描画
    await openDetail(id);
  }
}

function closeDetailModal() {
  document.getElementById('detailModal').classList.add('hidden');
  document.body.style.overflow = '';
}

function handleDetailModalClick(e) {
  if (e.target === e.currentTarget) closeDetailModal();
}

// ===== レシピ追加/編集モーダル =====
function openAddModal() {
  document.getElementById('modalTitle').textContent = '新しいレシピを追加';
  document.getElementById('editingId').value = '';
  document.getElementById('recipeForm').reset();
  document.getElementById('imagePreview').classList.add('hidden');
  selectedCategoryIds = [];
  selectedTagIds = [];
  renderFormCategories();
  renderFormTags();
  initIngredients();
  initSteps();
  document.getElementById('recipeModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

async function editRecipe(id) {
  closeDetailModal();
  const data = await api('GET', \`/recipes/\${id}\`);
  if (!data.success) return;
  const r = data.data;
  
  document.getElementById('modalTitle').textContent = 'レシピを編集';
  document.getElementById('editingId').value = id;
  document.getElementById('formTitle').value = r.title || '';
  document.getElementById('formDescription').value = r.description || '';
  document.getElementById('formSourceName').value = r.source_name || '';
  document.getElementById('formSourceUrl').value = r.source_url || '';
  document.getElementById('formImageUrl').value = r.image_url || '';
  document.getElementById('formServings').value = r.servings || 2;
  document.getElementById('formPrepTime').value = r.prep_time || 0;
  document.getElementById('formCookTime').value = r.cook_time || 0;
  document.getElementById('formDifficulty').value = r.difficulty || 'medium';
  document.getElementById('formNotes').value = r.notes || '';
  
  if (r.image_url) previewImage(r.image_url);
  
  selectedCategoryIds = r.categories.map(c => c.id);
  selectedTagIds = r.tags.map(t => t.id);
  renderFormCategories();
  renderFormTags();
  
  // 材料・手順
  document.getElementById('ingredientsList').innerHTML = '';
  r.ingredients.forEach(ing => addIngredient(ing.name, ing.amount, ing.unit));
  if (r.ingredients.length === 0) initIngredients();
  
  document.getElementById('stepsList').innerHTML = '';
  r.steps.forEach(s => addStep(s.description));
  if (r.steps.length === 0) initSteps();
  
  document.getElementById('recipeModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeRecipeModal() {
  document.getElementById('recipeModal').classList.add('hidden');
  document.body.style.overflow = '';
}

function handleModalClick(e) {
  if (e.target === e.currentTarget) closeRecipeModal();
}

// 画像プレビュー
function previewImage(url) {
  const preview = document.getElementById('imagePreview');
  const img = document.getElementById('previewImg');
  if (url) {
    img.src = url;
    preview.classList.remove('hidden');
    img.onerror = () => preview.classList.add('hidden');
  } else {
    preview.classList.add('hidden');
  }
}

// カテゴリトグル
function toggleCategory(id) {
  const idx = selectedCategoryIds.indexOf(id);
  if (idx >= 0) {
    selectedCategoryIds.splice(idx, 1);
    updateCatChip(id, false);
  } else {
    selectedCategoryIds.push(id);
    updateCatChip(id, true);
  }
}

function updateCatChip(id, selected) {
  const btn = document.querySelector(\`[data-catid="\${id}"]\`);
  if (!btn) return;
  const cat = categories.find(c => c.id === id);
  if (!cat) return;
  if (selected) {
    btn.style.background = hexToRgba(cat.color, 0.25);
    btn.style.borderColor = cat.color;
    btn.style.color = cat.color;
  } else {
    btn.style.background = hexToRgba(cat.color, 0.1);
    btn.style.borderColor = 'transparent';
    btn.style.color = cat.color;
  }
}

// タグトグル
function toggleTag(id) {
  const idx = selectedTagIds.indexOf(id);
  if (idx >= 0) {
    selectedTagIds.splice(idx, 1);
    updateTagChip(id, false);
  } else {
    selectedTagIds.push(id);
    updateTagChip(id, true);
  }
}

function updateTagChip(id, selected) {
  const btn = document.querySelector(\`[data-tagid="\${id}"]\`);
  if (!btn) return;
  if (selected) {
    btn.classList.add('bg-purple-100', 'border-purple-400', 'text-purple-700');
    btn.classList.remove('border-gray-200', 'text-gray-600');
  } else {
    btn.classList.remove('bg-purple-100', 'border-purple-400', 'text-purple-700');
    btn.classList.add('border-gray-200', 'text-gray-600');
  }
}

// 材料
function initIngredients() {
  document.getElementById('ingredientsList').innerHTML = '';
  addIngredient(); addIngredient(); addIngredient();
}

function addIngredient(name = '', amount = '', unit = '') {
  const div = document.createElement('div');
  div.className = 'ingredient-row';
  div.innerHTML = \`
    <input type="text" class="ing-name input-field flex-1" placeholder="材料名" value="\${name}">
    <input type="text" class="ing-amount input-field w-20" placeholder="量" value="\${amount}">
    <input type="text" class="ing-unit input-field w-16" placeholder="単位" value="\${unit}">
    <button type="button" onclick="this.parentElement.remove()" class="text-red-400 hover:text-red-600 px-2 flex-shrink-0">
      <i class="fas fa-times"></i>
    </button>
  \`;
  document.getElementById('ingredientsList').appendChild(div);
}

// 手順
function initSteps() {
  document.getElementById('stepsList').innerHTML = '';
  addStep(); addStep();
}

function addStep(desc = '') {
  const list = document.getElementById('stepsList');
  const num = list.children.length + 1;
  const div = document.createElement('div');
  div.className = 'step-row';
  div.innerHTML = \`
    <span class="flex-shrink-0 w-7 h-7 bg-purple-600 text-white rounded-full flex items-center justify-center text-sm font-bold">\${num}</span>
    <textarea class="step-desc input-field flex-1" rows="2" placeholder="手順\${num}を入力...">\${desc}</textarea>
    <button type="button" onclick="this.parentElement.remove();renumberSteps()" class="text-red-400 hover:text-red-600 px-2 flex-shrink-0">
      <i class="fas fa-times"></i>
    </button>
  \`;
  list.appendChild(div);
}

function renumberSteps() {
  document.querySelectorAll('#stepsList .step-row').forEach((row, i) => {
    const badge = row.querySelector('span');
    const ta = row.querySelector('textarea');
    if (badge) badge.textContent = i + 1;
    if (ta) ta.placeholder = \`手順\${i+1}を入力...\`;
  });
}

// フォーム送信
document.getElementById('recipeForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  
  const id = document.getElementById('editingId').value;
  const ingredients = [...document.querySelectorAll('#ingredientsList .ingredient-row')].map(row => ({
    name: row.querySelector('.ing-name').value.trim(),
    amount: row.querySelector('.ing-amount').value.trim(),
    unit: row.querySelector('.ing-unit').value.trim()
  })).filter(i => i.name);
  
  const steps = [...document.querySelectorAll('#stepsList .step-row')].map((row, i) => ({
    description: row.querySelector('.step-desc').value.trim()
  })).filter(s => s.description);
  
  const body = {
    title: document.getElementById('formTitle').value.trim(),
    description: document.getElementById('formDescription').value.trim(),
    source_name: document.getElementById('formSourceName').value.trim(),
    source_url: document.getElementById('formSourceUrl').value.trim(),
    image_url: document.getElementById('formImageUrl').value.trim(),
    servings: Number(document.getElementById('formServings').value),
    prep_time: Number(document.getElementById('formPrepTime').value),
    cook_time: Number(document.getElementById('formCookTime').value),
    difficulty: document.getElementById('formDifficulty').value,
    notes: document.getElementById('formNotes').value.trim(),
    ingredients,
    steps,
    category_ids: selectedCategoryIds,
    tag_ids: selectedTagIds
  };
  
  const method = id ? 'PUT' : 'POST';
  const path = id ? \`/recipes/\${id}\` : '/recipes';
  
  const data = await api(method, path, body);
  if (data.success) {
    showToast(id ? '✅ レシピを更新しました' : '✅ レシピを保存しました');
    closeRecipeModal();
    await loadRecipes();
  } else {
    showToast('❌ ' + (data.error || 'エラーが発生しました'));
  }
});

// 削除
async function deleteRecipe(id) {
  if (!confirm('このレシピを削除しますか？')) return;
  const data = await api('DELETE', \`/recipes/\${id}\`);
  if (data.success) {
    showToast('🗑️ レシピを削除しました');
    closeDetailModal();
    await loadRecipes();
  }
}

// ===== カテゴリ管理 =====
function openCategoryModal() {
  document.getElementById('newCategoryName').value = '';
  document.getElementById('newCategoryColor').value = '#4F46E5';
  document.querySelectorAll('.color-btn').forEach(btn => btn.style.outline = '');
  document.getElementById('categoryModal').classList.remove('hidden');
}

function closeCategoryModal() {
  document.getElementById('categoryModal').classList.add('hidden');
}

function selectColor(color) {
  document.getElementById('newCategoryColor').value = color;
  document.querySelectorAll('.color-btn').forEach(btn => {
    btn.style.outline = btn.dataset.color === color ? '3px solid #6366f1' : '';
    btn.style.outlineOffset = '2px';
  });
}

async function saveCategory() {
  const name = document.getElementById('newCategoryName').value.trim();
  const color = document.getElementById('newCategoryColor').value;
  if (!name) { showToast('カテゴリ名を入力してください'); return; }
  
  const data = await api('POST', '/categories', { name, color });
  if (data.success) {
    showToast('✅ カテゴリを追加しました');
    closeCategoryModal();
    await loadCategories();
    await loadRecipes();
  } else {
    showToast('❌ ' + (data.error || 'エラー'));
  }
}

// ===== タグ管理 =====
function openTagModal() {
  document.getElementById('newTagName').value = '';
  document.getElementById('tagModal').classList.remove('hidden');
}

function closeTagModal() {
  document.getElementById('tagModal').classList.add('hidden');
}

async function saveTag() {
  const name = document.getElementById('newTagName').value.trim();
  if (!name) { showToast('タグ名を入力してください'); return; }
  
  const data = await api('POST', '/tags', { name });
  if (data.success) {
    showToast('✅ タグを追加しました');
    closeTagModal();
    await loadTags();
  } else {
    showToast('❌ ' + (data.error || 'エラー'));
  }
}

// ===== ユーティリティ =====
function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1,3), 16);
  const g = parseInt(hex.slice(3,5), 16);
  const b = parseInt(hex.slice(5,7), 16);
  return \`rgba(\${r},\${g},\${b},\${alpha})\`;
}

// スタイル
document.head.insertAdjacentHTML('beforeend', \`
  <style>
    .active-filter { background: #f5f3ff !important; color: #7c3aed !important; font-weight: 700 !important; }
  </style>
\`);

// 初期化
init();
</script>
</body>
</html>`)
})

export default app
