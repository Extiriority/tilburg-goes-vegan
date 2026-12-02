import { z } from 'zod';
import { pantryCategories,pantryUnits } from '../../pantry.ts';

export const pantryInput = z.object({
  id:z.string().max(100), version:z.coerce.number().int().nonnegative(),
  nameEn:z.string().trim().min(1).max(100),nameNl:z.string().trim().min(1).max(100),
  notes:z.string().trim().max(100).default(''),
  category:z.enum(pantryCategories),unit:z.enum(pantryUnits),
  quantity:z.string().trim().refine(value=>value==='' || /^\d{1,7}(?:[.,]\d{1,3})?$/.test(value),'quantity')
    .transform(value=>value===''?null:Math.round(Number(value.replace(',','.'))*1000))
    .refine(value=>value===null || (Number.isSafeInteger(value)&&value>=0&&value<=1000000000),'quantity'),
});

export async function savePantryItem(db:D1Database,input:z.infer<typeof pantryInput>,now=Date.now()) {
  if (!input.id) {
    const id=crypto.randomUUID();
    await db.prepare('INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,updated_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(id,input.nameEn,input.nameNl,input.category,input.quantity,input.unit,input.notes,now).run();
    return id;
  }
  const result=await db.prepare(`UPDATE pantry_items SET name_en=?,name_nl=?,category=?,quantity_milli=?,unit=?,notes=?,version=version+1,updated_at=? WHERE id=? AND version=?`)
    .bind(input.nameEn,input.nameNl,input.category,input.quantity,input.unit,input.notes,now,input.id,input.version).run();
  return result.meta.changes===1?input.id:null;
}
