import { Hono } from 'hono'

type Bindings = {
  DB: D1Database
}

const tagsRoute = new Hono<{ Bindings: Bindings }>()

// タグ一覧取得
tagsRoute.get('/', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT t.*, COUNT(rt.recipe_id) as recipe_count
      FROM tags t
      LEFT JOIN recipe_tags rt ON t.id = rt.tag_id
      GROUP BY t.id
      ORDER BY t.name ASC
    `).all()
    
    return c.json({ success: true, data: results })
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

// タグ作成
tagsRoute.post('/', async (c) => {
  try {
    const { name } = await c.req.json()
    
    if (!name) {
      return c.json({ success: false, error: 'タグ名は必須です' }, 400)
    }

    const result = await c.env.DB.prepare(`
      INSERT INTO tags (name) VALUES (?)
    `).bind(name).run()
    
    return c.json({ success: true, data: { id: result.meta.last_row_id, name } }, 201)
  } catch (err: any) {
    if (err.message?.includes('UNIQUE')) {
      return c.json({ success: false, error: 'このタグは既に存在します' }, 409)
    }
    return c.json({ success: false, error: err.message }, 500)
  }
})

// タグ削除
tagsRoute.delete('/:id', async (c) => {
  const id = c.req.param('id')
  
  try {
    await c.env.DB.prepare(`DELETE FROM tags WHERE id = ?`).bind(id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500)
  }
})

export default tagsRoute
