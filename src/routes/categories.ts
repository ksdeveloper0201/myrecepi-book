import { Hono } from 'hono'

type Bindings = {
  DB: D1Database
}

const categoriesRoute = new Hono<{ Bindings: Bindings }>()

// カテゴリ一覧取得
categoriesRoute.get('/', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT c.*, COUNT(rc.recipe_id) as recipe_count
      FROM categories c
      LEFT JOIN recipe_categories rc ON c.id = rc.category_id
      GROUP BY c.id
      ORDER BY c.name ASC
    `).all()
    
    return c.json({ success: true, data: results })
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

// カテゴリ作成
categoriesRoute.post('/', async (c) => {
  try {
    const { name, color } = await c.req.json()
    
    if (!name) {
      return c.json({ success: false, error: 'カテゴリ名は必須です' }, 400)
    }

    const result = await c.env.DB.prepare(`
      INSERT INTO categories (name, color) VALUES (?, ?)
    `).bind(name, color || '#4F46E5').run()
    
    return c.json({ success: true, data: { id: result.meta.last_row_id } }, 201)
  } catch (err: any) {
    if (err.message?.includes('UNIQUE')) {
      return c.json({ success: false, error: 'このカテゴリ名は既に存在します' }, 409)
    }
    return c.json({ success: false, error: err.message }, 500)
  }
})

// カテゴリ削除
categoriesRoute.delete('/:id', async (c) => {
  const id = c.req.param('id')
  
  try {
    await c.env.DB.prepare(`DELETE FROM categories WHERE id = ?`).bind(id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

export default categoriesRoute
