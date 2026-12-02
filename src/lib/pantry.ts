export const pantryUnits = ['g','kg','ml','l','pcs','jars','cans','packets','tbsp','cubes','bulbs'] as const;
export const pantryCategories = ['spices','liquids','baking','other','sauces','oils','dry','canned'] as const;
export type PantryCategory = typeof pantryCategories[number];
export type PantryUnit = typeof pantryUnits[number];
export type PantryItem = {id:string;name_en:string;name_nl:string;category:PantryCategory;quantity_milli:number|null;unit:PantryUnit;version:number;updated_at:number;notes?:string};
export const pantryCategoryLabels = {
  liquids:{en:'Liquids',nl:'Vloeistoffen'}, baking:{en:'Baking',nl:'Bakken'}, other:{en:'Other',nl:'Overig'},
  spices:{en:'Herbs & spices',nl:'Kruiden & specerijen'}, sauces:{en:'Sauces & condiments',nl:'Sauzen & smaakmakers'},
  oils:{en:'Oils & vinegars',nl:'Olie & azijn'}, dry:{en:'Dry staples',nl:'Droge voorraad'},canned:{en:'Tins & jars',nl:'Blikken & potten'},
};
export const pantryUnitLabels = {
  g:{en:'g',nl:'g'},kg:{en:'kg',nl:'kg'},ml:{en:'ml',nl:'ml'},l:{en:'l',nl:'l'},pcs:{en:'pieces',nl:'stuks'},
  tbsp:{en:'tbsp',nl:'el'},cubes:{en:'cubes',nl:'blokjes'},bulbs:{en:'bulbs',nl:'bollen'},
  jars:{en:'jars',nl:'potten'},cans:{en:'cans',nl:'blikken'},packets:{en:'packets',nl:'pakken'},
};

export function formatPantryAmount(item:PantryItem,locale:'en'|'nl') {
  if(item.quantity_milli===null) return locale==='nl'?'Nog niet geteld':'Not counted';
  return `${new Intl.NumberFormat(locale==='nl'?'nl-NL':'en-GB',{maximumFractionDigits:3}).format(item.quantity_milli/1000)} ${pantryUnitLabels[item.unit][locale]}${item.notes?` (${item.notes})`:""}`;
}

export function pantryWhatsapp(items:PantryItem[],locale:'en'|'nl') {
  const nl=locale==='nl';
  const sorted=[...items].sort((a,b)=>(nl?a.name_nl:a.name_en).localeCompare(nl?b.name_nl:b.name_en,locale));
  const available=sorted.filter(item=>item.quantity_milli!==null&&item.quantity_milli>0);
  const empty=sorted.filter(item=>item.quantity_milli===0);
  const unknown=sorted.filter(item=>item.quantity_milli===null).length;
  const name=(item:PantryItem)=>nl?item.name_nl:item.name_en;
  const lines=[nl?'*Voorraad — Tilburg Goes Vegan*':'*Pantry — Tilburg Goes Vegan*','',nl?'*Beschikbaar*':'*Available*',
    ...(available.length?available.map(item=>`• ${name(item)}: ${formatPantryAmount(item,locale)}`):[nl?'Nog geen beschikbare voorraad geteld.':'No available stock counted yet.'])];
  if(empty.length) lines.push('',nl?'*Op*':'*Empty*',...empty.map(item=>`• ${name(item)}`));
  if(unknown) lines.push('',nl?(unknown===1?'1 ander ingrediënt is nog niet geteld.':`${unknown} andere ingrediënten zijn nog niet geteld.`):(unknown===1?'1 other ingredient has not been counted yet.':`${unknown} other ingredients have not been counted yet.`));
  return lines.join('\n');
}

/** Starter checklist, not a claim that these ingredients are currently stocked. */
export const pantryStarters: {id:string;en:string;nl:string;category:PantryCategory;unit:PantryUnit}[] = [
  ...[
    ['salt','Salt','Zout'],['black-pepper','Black pepper','Zwarte peper'],['paprika','Sweet paprika','Paprikapoeder'],
    ['smoked-paprika','Smoked paprika','Gerookt paprikapoeder'],['cumin','Ground cumin','Gemalen komijn'],
    ['coriander','Ground coriander','Gemalen koriander'],['turmeric','Turmeric','Kurkuma'],['curry','Curry powder','Kerriepoeder'],
    ['garam-masala','Garam masala','Garam masala'],['chili-flakes','Chili flakes','Chilivlokken'],['chili-powder','Chili powder','Chilipoeder'],
    ['cayenne','Cayenne pepper','Cayennepeper'],['cinnamon','Cinnamon','Kaneel'],['nutmeg','Nutmeg','Nootmuskaat'],
    ['ginger','Ground ginger','Gemberpoeder'],['garlic-powder','Garlic powder','Knoflookpoeder'],['onion-powder','Onion powder','Uienpoeder'],
    ['oregano','Dried oregano','Gedroogde oregano'],['basil','Dried basil','Gedroogde basilicum'],['thyme','Dried thyme','Gedroogde tijm'],
    ['rosemary','Dried rosemary','Gedroogde rozemarijn'],['bay-leaf','Bay leaves','Laurier'],['dill','Dried dill','Gedroogde dille'],
    ['parsley','Dried parsley','Gedroogde peterselie'],['mint','Dried mint','Gedroogde munt'],['cloves','Cloves','Kruidnagel'],
    ['cardamom','Cardamom','Kardemom'],['mustard-seeds','Mustard seeds','Mosterdzaad'],['fennel-seeds','Fennel seeds','Venkelzaad'],
    ['cumin-seeds','Cumin seeds','Komijnzaad'],['coriander-seeds','Coriander seeds','Korianderzaad'],
    ['sesame-seeds','Sesame seeds','Sesamzaad'],['sumac','Sumac','Sumak'],['zaatar','Za’atar','Za’atar'],
  ].map(([id,en,nl])=>({id:`pantry-${id}`,en,nl,category:'spices' as const,unit:'g' as const})),
  ...[
    ['soy-sauce','Soy sauce','Sojasaus'],['tamari','Tamari','Tamari'],['hot-sauce','Hot sauce','Hete saus'],
    ['mustard','Mustard','Mosterd'],['maple-syrup','Maple syrup','Ahornsiroop'],
  ].map(([id,en,nl])=>({id:`pantry-${id}`,en,nl,category:'sauces' as const,unit:'ml' as const})),
  {id:'pantry-tahini',en:'Tahini',nl:'Tahin',category:'sauces',unit:'g'},
  {id:'pantry-miso',en:'Miso paste',nl:'Misopasta',category:'sauces',unit:'g'},
  ...[
    ['olive-oil','Olive oil','Olijfolie'],['sunflower-oil','Sunflower oil','Zonnebloemolie'],['sesame-oil','Sesame oil','Sesamolie'],
    ['apple-vinegar','Apple cider vinegar','Appelazijn'],['rice-vinegar','Rice vinegar','Rijstazijn'],['balsamic','Balsamic vinegar','Balsamicoazijn'],
  ].map(([id,en,nl])=>({id:`pantry-${id}`,en,nl,category:'oils' as const,unit:'ml' as const})),
  ...[
    ['nutritional-yeast','Nutritional yeast','Edelgistvlokken'],['stock-powder','Vegetable stock powder','Groentebouillonpoeder'],
    ['flour','Flour','Bloem'],['cornstarch','Cornstarch','Maizena'],['sugar','Sugar','Suiker'],['baking-powder','Baking powder','Bakpoeder'],
    ['rice','Rice','Rijst'],['pasta','Pasta','Pasta'],['couscous','Couscous','Couscous'],['red-lentils','Red lentils','Rode linzen'],
    ['oats','Rolled oats','Havermout'],['breadcrumbs','Breadcrumbs','Paneermeel'],
  ].map(([id,en,nl])=>({id:`pantry-${id}`,en,nl,category:'dry' as const,unit:'g' as const})),
  ...[
    ['chickpeas','Chickpeas','Kikkererwten'],['kidney-beans','Kidney beans','Kidneybonen'],['black-beans','Black beans','Zwarte bonen'],
    ['tomatoes','Chopped tomatoes','Tomatenblokjes'],['tomato-paste','Tomato paste','Tomatenpuree'],['coconut-milk','Coconut milk','Kokosmelk'],
  ].map(([id,en,nl])=>({id:`pantry-${id}`,en,nl,category:'canned' as const,unit:'cans' as const})),
];
