import {expect,it} from 'vitest';
import {pantryWhatsapp,formatPantryAmount,type PantryItem} from '../src/lib/pantry';
it('copies counted stock and empty items without inventing unknown stock',()=>{
  const base={category:'spices',unit:'g',version:0,updated_at:0} as const;
  const items:PantryItem[]=[{...base,id:'a',name_en:'Cumin',name_nl:'Komijn',quantity_milli:12125},{...base,id:'b',name_en:'Paprika',name_nl:'Paprika',quantity_milli:0},{...base,id:'c',name_en:'Salt',name_nl:'Zout',quantity_milli:null}];
  const text=pantryWhatsapp(items,'en');
  expect(text).toContain('Cumin: 12.125 g');
  expect(text).toContain('*Empty*\n• Paprika');
  expect(text).toContain('1 other ingredient has not been counted yet.');
  expect(text).not.toContain('Salt:');
  expect(formatPantryAmount(items[0],'nl')).toBe('12,125 g');
});
