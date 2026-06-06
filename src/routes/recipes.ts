import { Hono } from 'hono'

type Bindings = {
  DB: D1Database
}

const recipesRoute = new Hono<{ Bindings: Bindings }>()

// レシピ一覧取得
recipesRoute.get('/', async (c) => {
  const { search, category, tag, favorite, sort } = c.req.query()
  
  try {
    let query = `
      SELECT DISTINCT
        r.id, r.title, r.description, r.source_url, r.source_name,
        r.image_url, r.servings, r.prep_time, r.cook_time,
        r.difficulty, r.is_favorite, r.notes, r.created_at, r.updated_at,
        GROUP_CONCAT(DISTINCT c.name) as category_names,
        GROUP_CONCAT(DISTINCT c.color) as category_colors,
        GROUP_CONCAT(DISTINCT t.name) as tag_names,
        GROUP_CONCAT(DISTINCT cat.id) as category_ids,
        GROUP_CONCAT(DISTINCT tg.id) as tag_ids
      FROM recipes r
      LEFT JOIN recipe_categories rc ON r.id = rc.recipe_id
      LEFT JOIN categories cat ON rc.category_id = cat.id
      LEFT JOIN categories c ON rc.category_id = c.id
      LEFT JOIN recipe_tags rt ON r.id = rt.recipe_id
      LEFT JOIN tags tg ON rt.tag_id = tg.id
      LEFT JOIN tags t ON rt.tag_id = t.id
      WHERE 1=1
    `
    const params: (string | number)[] = []

    if (search) {
      query += ` AND (r.title LIKE ? OR r.description LIKE ?)`
      params.push(`%${search}%`, `%${search}%`)
    }

    if (category) {
      query += ` AND cat.id = ?`
      params.push(Number(category))
    }

    if (tag) {
      query += ` AND tg.id = ?`
      params.push(Number(tag))
    }

    if (favorite === '1') {
      query += ` AND r.is_favorite = 1`
    }

    query += ` GROUP BY r.id`

    if (sort === 'title') {
      query += ` ORDER BY r.title ASC`
    } else if (sort === 'difficulty') {
      query += ` ORDER BY CASE r.difficulty WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 WHEN 'hard' THEN 3 END`
    } else {
      query += ` ORDER BY r.created_at DESC`
    }

    const { results } = await c.env.DB.prepare(query).bind(...params).all()
    
    const recipes = results.map((r: any) => ({
      ...r,
      is_favorite: r.is_favorite === 1,
      categories: r.category_names 
        ? r.category_names.split(',').map((name: string, i: number) => ({
            name,
            color: r.category_colors?.split(',')[i] || '#4F46E5'
          }))
        : [],
      tags: r.tag_names ? r.tag_names.split(',') : []
    }))

    return c.json({ success: true, data: recipes })
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

// レシピ詳細取得
recipesRoute.get('/:id', async (c) => {
  const id = c.req.param('id')
  
  try {
    const recipe = await c.env.DB.prepare(`
      SELECT r.*,
        GROUP_CONCAT(DISTINCT c.id || ':' || c.name || ':' || c.color) as categories_data,
        GROUP_CONCAT(DISTINCT t.id || ':' || t.name) as tags_data
      FROM recipes r
      LEFT JOIN recipe_categories rc ON r.id = rc.recipe_id
      LEFT JOIN categories c ON rc.category_id = c.id
      LEFT JOIN recipe_tags rt ON r.id = rt.recipe_id
      LEFT JOIN tags t ON rt.tag_id = t.id
      WHERE r.id = ?
      GROUP BY r.id
    `).bind(id).first()

    if (!recipe) {
      return c.json({ success: false, error: 'Recipe not found' }, 404)
    }

    const ingredients = await c.env.DB.prepare(`
      SELECT * FROM ingredients WHERE recipe_id = ? ORDER BY sort_order ASC
    `).bind(id).all()

    const steps = await c.env.DB.prepare(`
      SELECT * FROM steps WHERE recipe_id = ? ORDER BY step_number ASC
    `).bind(id).all()

    const r = recipe as any
    const categories = r.categories_data
      ? r.categories_data.split(',').map((d: string) => {
          const [cid, name, color] = d.split(':')
          return { id: Number(cid), name, color }
        })
      : []
    
    const tags = r.tags_data
      ? r.tags_data.split(',').map((d: string) => {
          const [tid, name] = d.split(':')
          return { id: Number(tid), name }
        })
      : []

    return c.json({
      success: true,
      data: {
        ...r,
        is_favorite: r.is_favorite === 1,
        categories,
        tags,
        ingredients: ingredients.results,
        steps: steps.results
      }
    })
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

// レシピ作成
recipesRoute.post('/', async (c) => {
  try {
    const body = await c.req.json()
    const {
      title, description, source_url, source_name, image_url,
      servings, prep_time, cook_time, difficulty, notes,
      ingredients = [], steps = [], category_ids = [], tag_ids = []
    } = body

    if (!title) {
      return c.json({ success: false, error: 'タイトルは必須です' }, 400)
    }

    const result = await c.env.DB.prepare(`
      INSERT INTO recipes (title, description, source_url, source_name, image_url, servings, prep_time, cook_time, difficulty, notes, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).bind(
      title, description || null, source_url || null, source_name || null,
      image_url || null, servings || 2, prep_time || 0, cook_time || 0,
      difficulty || 'medium', notes || null
    ).run()

    const recipeId = result.meta.last_row_id

    // 材料挿入
    for (let i = 0; i < ingredients.length; i++) {
      const ing = ingredients[i]
      if (ing.name) {
        await c.env.DB.prepare(`
          INSERT INTO ingredients (recipe_id, name, amount, unit, sort_order)
          VALUES (?, ?, ?, ?, ?)
        `).bind(recipeId, ing.name, ing.amount || null, ing.unit || null, i).run()
      }
    }

    // 手順挿入
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i]
      if (step.description) {
        await c.env.DB.prepare(`
          INSERT INTO steps (recipe_id, step_number, description)
          VALUES (?, ?, ?)
        `).bind(recipeId, i + 1, step.description).run()
      }
    }

    // カテゴリ関連付け
    for (const catId of category_ids) {
      await c.env.DB.prepare(`
        INSERT OR IGNORE INTO recipe_categories (recipe_id, category_id) VALUES (?, ?)
      `).bind(recipeId, catId).run()
    }

    // タグ関連付け
    for (const tagId of tag_ids) {
      await c.env.DB.prepare(`
        INSERT OR IGNORE INTO recipe_tags (recipe_id, tag_id) VALUES (?, ?)
      `).bind(recipeId, tagId).run()
    }

    return c.json({ success: true, data: { id: recipeId } }, 201)
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

// レシピ更新
recipesRoute.put('/:id', async (c) => {
  const id = c.req.param('id')
  
  try {
    const body = await c.req.json()
    const {
      title, description, source_url, source_name, image_url,
      servings, prep_time, cook_time, difficulty, notes,
      ingredients = [], steps = [], category_ids = [], tag_ids = []
    } = body

    if (!title) {
      return c.json({ success: false, error: 'タイトルは必須です' }, 400)
    }

    await c.env.DB.prepare(`
      UPDATE recipes SET
        title = ?, description = ?, source_url = ?, source_name = ?,
        image_url = ?, servings = ?, prep_time = ?, cook_time = ?,
        difficulty = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
      title, description || null, source_url || null, source_name || null,
      image_url || null, servings || 2, prep_time || 0, cook_time || 0,
      difficulty || 'medium', notes || null, id
    ).run()

    // 材料・手順をリセットして再挿入
    await c.env.DB.prepare(`DELETE FROM ingredients WHERE recipe_id = ?`).bind(id).run()
    await c.env.DB.prepare(`DELETE FROM steps WHERE recipe_id = ?`).bind(id).run()
    await c.env.DB.prepare(`DELETE FROM recipe_categories WHERE recipe_id = ?`).bind(id).run()
    await c.env.DB.prepare(`DELETE FROM recipe_tags WHERE recipe_id = ?`).bind(id).run()

    for (let i = 0; i < ingredients.length; i++) {
      const ing = ingredients[i]
      if (ing.name) {
        await c.env.DB.prepare(`
          INSERT INTO ingredients (recipe_id, name, amount, unit, sort_order)
          VALUES (?, ?, ?, ?, ?)
        `).bind(id, ing.name, ing.amount || null, ing.unit || null, i).run()
      }
    }

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i]
      if (step.description) {
        await c.env.DB.prepare(`
          INSERT INTO steps (recipe_id, step_number, description)
          VALUES (?, ?, ?)
        `).bind(id, i + 1, step.description).run()
      }
    }

    for (const catId of category_ids) {
      await c.env.DB.prepare(`
        INSERT OR IGNORE INTO recipe_categories (recipe_id, category_id) VALUES (?, ?)
      `).bind(id, catId).run()
    }

    for (const tagId of tag_ids) {
      await c.env.DB.prepare(`
        INSERT OR IGNORE INTO recipe_tags (recipe_id, tag_id) VALUES (?, ?)
      `).bind(id, tagId).run()
    }

    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

// お気に入りトグル
recipesRoute.patch('/:id/favorite', async (c) => {
  const id = c.req.param('id')
  
  try {
    const recipe = await c.env.DB.prepare(
      `SELECT is_favorite FROM recipes WHERE id = ?`
    ).bind(id).first() as any

    if (!recipe) {
      return c.json({ success: false, error: 'Recipe not found' }, 404)
    }

    const newFavorite = recipe.is_favorite === 1 ? 0 : 1
    await c.env.DB.prepare(
      `UPDATE recipes SET is_favorite = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).bind(newFavorite, id).run()

    return c.json({ success: true, data: { is_favorite: newFavorite === 1 } })
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

// レシピ削除
recipesRoute.delete('/:id', async (c) => {
  const id = c.req.param('id')
  
  try {
    await c.env.DB.prepare(`DELETE FROM recipes WHERE id = ?`).bind(id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

export default recipesRoute
