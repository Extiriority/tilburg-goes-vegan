import { expect, it } from 'vitest';
import { scaleRecipeQuantity, validServings } from '../src/lib/recipe-servings';

it('scales the uploaded 18-person recipe without changing package sizes', () => {
  expect(scaleRecipeQuantity('2,25 kg',18,6,'nl')).toEqual({quantity:'0,75 kg',needsReview:false});
  expect(scaleRecipeQuantity('9 grote',18,6,'nl').quantity).toBe('3 grote');
  expect(scaleRecipeQuantity('135 g',18,6,'nl').quantity).toBe('45 g');
  expect(scaleRecipeQuantity('4,5 flesjes van 33 cl',18,6,'nl').quantity).toBe('1,5 flesjes van 33 cl');
  expect(scaleRecipeQuantity('2,5 kg (ca. 18–20 stronken)',18,9,'nl').quantity).toBe('1,25 kg (ca. 9–10 stronken)');
  expect(scaleRecipeQuantity('4–5 takjes',18,36,'nl').quantity).toBe('8–10 takjes');
});

it('handles fractions, decimal points, ranges and packet counts', () => {
  expect(scaleRecipeQuantity('1 1/2 tbsp',4,8,'en').quantity).toBe('3 tbsp');
  expect(scaleRecipeQuantity('½ el',4,2,'nl').quantity).toBe('0,25 el');
  expect(scaleRecipeQuantity('1½ cups',4,8,'en').quantity).toBe('3 cups');
  expect(scaleRecipeQuantity('0.125 l',4,8,'en').quantity).toBe('0.25 l');
  expect(scaleRecipeQuantity('2 to 3 tsp',4,8,'en').quantity).toBe('4–6 tsp');
  expect(scaleRecipeQuantity('4 × 15 g',4,2,'en').quantity).toBe('2 × 15 g');
  expect(scaleRecipeQuantity('about 2 bottles of 330 ml',4,8,'en').quantity).toBe('about 4 bottles of 330 ml');
});

it('preserves qualitative amounts and flags ambiguous composites for review', () => {
  expect(scaleRecipeQuantity('naar smaak',18,6,'nl')).toEqual({quantity:'naar smaak',needsReview:false});
  for(const quantity of ['1.000 g','1,000 g','1 kg + 2 el','50%','1/0 el','2 kg (of 3 blikken)']) {
    expect(scaleRecipeQuantity(quantity,18,6,'nl')).toEqual({quantity,needsReview:true});
  }
});

it('keeps source text at the base count and rejects invalid serving counts', () => {
  expect(scaleRecipeQuantity(' 1/2 el ',18,18,'nl').quantity).toBe(' 1/2 el ');
  for(const count of [0,-1,1.5,NaN,Infinity,1001]) {
    expect(validServings(count)).toBe(false);
    expect(scaleRecipeQuantity('9 uien',18,count,'nl').quantity).toBe('9 uien');
  }
  expect(scaleRecipeQuantity('9 uien',0,6,'nl').quantity).toBe('9 uien');
  expect(validServings(1)).toBe(true);
  expect(validServings(1000)).toBe(true);
  expect(scaleRecipeQuantity('1 g',1000,1,'nl').quantity).toBe('0,001 g');
});
