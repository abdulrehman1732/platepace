export const MEALS = [
 [['Eggs, labneh & whole-wheat toast',370],['Chicken machboos with cucumber salad',620],['Lentil soup with hummus & pita',470],['Greek yogurt & berries',190]],
 [['Greek yogurt, oats & banana',390],['Grilled fish, bulgur & fattoush',580],['Chicken shawarma bowl with tahini',520],['Apple & almonds',200]],
 [['Foul medames with tomato & pita',430],['Beef kofta, rice & grilled vegetables',630],['Tuna, chickpea & cucumber salad',460],['Orange & plain yogurt',170]],
 [['Spinach omelette & toast',390],['Chicken biryani with raita',640],['Grilled halloumi & quinoa salad',480],['Dates & walnuts',190]],
 [['Overnight oats with berries',410],['Chicken kebab, hummus & pita',610],['Baked salmon, potatoes & greens',540],['Apple & peanut butter',210]],
 [['Shakshuka with whole-wheat pita',410],['Lentil rice with salad & yogurt',570],['Turkey wrap with vegetable soup',490],['Pear & almonds',190]],
 [['Labneh, avocado & whole-wheat toast',420],['Grilled prawns, rice & fattoush',600],['Chicken & vegetable stew with bulgur',510],['Greek yogurt & dates',200]]
];
export const FOODS = [
 ['Grilled chicken',280,'1 medium cooked portion'],['Chicken shawarma wrap',510,'1 medium wrap'],['Chicken biryani',560,'1 bowl'],['Chicken machboos',590,'1 serving'],['White or basmati rice',205,'1 cup cooked'],['Brown rice',215,'1 cup cooked'],['Grilled beef kebab',330,'1 medium portion'],['Grilled fish',240,'1 fillet'],['Fried chicken',340,'1 medium piece'],['French fries',310,'1 medium portion'],['Garden salad',100,'1 bowl with light dressing'],['Fattoush',190,'1 bowl'],['Chickpea hummus',160,'¼ cup'],['Pita bread',165,'1 medium pita'],['Lentil soup',200,'1 bowl'],['Pizza slice',285,'1 slice'],['Cheeseburger',560,'1 burger'],['Pasta with tomato sauce',390,'1 bowl'],['Scrambled eggs',200,'2 eggs with cooking fat'],['Boiled eggs',155,'2 eggs'],['Labneh',145,'½ cup'],['Oatmeal',160,'1 cup cooked'],['Greek yogurt',140,'1 cup plain'],['Banana',105,'1 medium'],['Apple',95,'1 medium'],['Dates',130,'2 large dates'],['Chocolate cake',380,'1 slice'],['Croissant',260,'1 medium'],['Doughnut',270,'1 medium'],['Grilled salmon',310,'1 fillet'],['Cooked vegetables',90,'1 cup'],['Mashed potatoes',210,'1 cup'],['Sushi rolls',300,'6 pieces'],['Falafel',225,'4 pieces'],['Toast',150,'2 slices'],['Pancakes',350,'2 pancakes with syrup'],['Noodle soup',430,'1 bowl'],['Steak',350,'1 medium portion']
];
export const DRINKS = [
 ['Water',0,'250 ml'],['Cola or soft drink',140,'330 ml, regular'],['Orange juice',110,'250 ml'],['Black coffee',5,'250 ml, unsweetened'],['Milk coffee or latte',150,'250 ml, unsweetened'],['Milk tea or karak',120,'200 ml, sweetened'],['Tea',2,'250 ml, unsweetened'],['Milk',125,'250 ml'],['Fruit smoothie',240,'350 ml']
];
export function calories(profile) {
  if (!profile) return null;
  const base = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age + (profile.sex === 'male' ? 5 : -161);
  const maintenance = base * profile.activity;
  // Keep automatic targets conservative and avoid generating a deficit below the planning floor.
  return maintenance >= 1900 ? Math.ceil((maintenance - 400) / 50) * 50 : null;
}
export function goalRate(profile) {
  return (profile.weight - profile.goal) / (profile.weeks || 13);
}
export function mealPlan(day, budget) {
  return MEALS[day].map(([name, baseline], index, list) => ({
    name, slot: ['Breakfast','Lunch','Dinner','Snack'][index],
    kcal: budget ? Math.round(budget * baseline / list.reduce((sum, meal) => sum + meal[1], 0) / 10) * 10 : baseline
  }));
}

export function photoChoices([name, kcal, portion]) {
  const choices = (servings, bounds) => servings.map(([label, multiple]) => ({
    label,
    kcal: Math.round(kcal * multiple),
    low: Math.round(bounds[0] * multiple),
    high: Math.round(bounds[1] * multiple)
  }));
  if (name === 'Milk tea or karak') return [
    {label:'Unsweetened karak · 200 ml',kcal:65,low:40,high:95,name:'Unsweetened karak'},
    {label:'Sweetened karak · 200 ml',kcal:120,low:85,high:165,name:'Sweetened karak'},
    {label:'Large sweetened karak · 300 ml',kcal:180,low:125,high:250,name:'Large sweetened karak'}
  ];
  if (name === 'Cola or soft drink') return [
    {label:'Zero sugar · 330 ml',kcal:0,low:0,high:5,name:'Zero-sugar soft drink'},
    {label:'Regular · 330 ml',kcal:140,low:125,high:155,name:'Regular soft drink'},
    {label:'Regular · 500 ml',kcal:210,low:190,high:235,name:'Large regular soft drink'}
  ];
  if (name === 'Water') return [{label:portion,kcal:0,low:0,high:0}];
  const rice = name === 'White or basmati rice' || name === 'Brown rice';
  const servings = rice ? [['½ cup cooked',.5],[portion,1],['1½ cups cooked',1.5]] : [['½ portion',.5],[portion,1],['1½ portions',1.5]];
  return choices(servings, [kcal * .75,kcal * 1.3]);
}

export function estimateTotals(rows) {
  return rows.reduce((result, {kcal, range}) => ({
    kcal:result.kcal + kcal,
    low:result.low + (range ? range.low : kcal),
    high:result.high + (range ? range.high : kcal)
  }), {kcal:0,low:0,high:0});
}

const MEAL_IDEAS = [
  ['Eggs, labneh & toast',370,'2 eggs, 2 tbsp labneh and 2 slices of toast',10,'home',true,'Breakfast'],
  ['Greek yogurt, banana & oats',390,'¾ cup plain yogurt, 1 banana and ½ cup dry oats',5,'home',true,'Breakfast'],
  ['Shakshuka & pita',410,'2 eggs in tomato sauce and 1 medium pita',20,'home',true,'Breakfast'],
  ['Tuna & chickpea salad',460,'1 small can tuna, ½ cup chickpeas, vegetables and dressing',10,'home',false],
  ['Chicken machboos & cucumber salad',620,'1 cup rice, 1 piece of chicken and cucumber salad',45,'home',false],
  ['Lentil soup, hummus & pita',470,'1½ cups soup, ¼ cup hummus and 1 small pita',25,'home',true],
  ['Chana chaat & yogurt',400,'1 cup chickpeas with tomato, onion and a side of plain yogurt',10,'home',true],
  ['Salmon, potato & greens',540,'1 fillet, 1 medium potato and 1 cup greens',30,'home',false],
  ['Apple & almonds',200,'1 medium apple and a small handful of almonds',5,'home',true,'Snack'],
  ['Yogurt & berries',190,'¾ cup Greek yogurt and ½ cup berries',5,'home',true,'Snack'],
  ['Omelette & toast',360,'2 eggs, 1 slice of toast and a side salad',10,'home',true],
  ['Vegetable dal & roti',490,'1 bowl dal, 1 roti, vegetables and a little yogurt',30,'home',true],
  ['Chicken & rice bowl',520,'½ cup cooked rice, 1 palm-sized piece of chicken and salad',10,'leftovers',false,null,['Rice','Chicken']],
  ['Egg & vegetable fried rice',420,'¾ cup cooked rice, 2 eggs, vegetables and 1 tsp oil',10,'leftovers',true,null,['Rice']],
  ['Rice, chickpeas & yogurt bowl',450,'½ cup cooked rice, ½ cup chickpeas, cucumber and yogurt',10,'leftovers',true,null,['Rice']],
  ['Chicken & cucumber wrap',410,'1 small wrap, 1 palm-sized piece of chicken and yogurt sauce',10,'leftovers',false,null,['Chicken']],
  ['Chicken, tomato & fattoush',370,'1 palm-sized piece of chicken and 1 bowl fattoush',10,'leftovers',false,null,['Chicken']],
  ['Lentils & toast',330,'1 cup cooked lentils, tomato and 1 slice of toast',10,'leftovers',true,null,['Lentils']],
  ['Lentil & cucumber bowl',400,'1 cup cooked lentils, cucumber, yogurt and a little olive oil',10,'leftovers',true,null,['Lentils']],
  ['Roasted vegetable & hummus pita',390,'1 pita, ¾ cup vegetables and ¼ cup hummus',10,'leftovers',true,null,['Vegetables']],
  ['Vegetable omelette',310,'2 eggs, ½ cup cooked vegetables and 1 slice of toast',10,'leftovers',true,'Breakfast',['Vegetables']],
  ['Grilled chicken shawarma wrap',510,'1 medium wrap with sauce on the side',0,'order',false],
  ['Chicken tikka & salad',450,'1 portion of grilled tikka with salad and mint yogurt',0,'order',false],
  ['Grilled fish, rice & salad',560,'1 fillet with half a rice serving and a side salad',0,'order',false],
  ['Falafel & hummus plate',480,'4 falafel, ¼ cup hummus and a side salad',0,'order',true],
  ['Lentil soup & small pita',330,'1 bowl of soup and 1 small pita',0,'order',true],
  ['Foul medames & pita',430,'1 small bowl with tomato and 1 small pita',0,'order',true,'Breakfast'],
  ['Labneh wrap with cucumber',310,'1 small wrap with labneh and cucumber',0,'order',true,'Breakfast']
];

export function nextMealIdeas({mode, minutes, vegetarian, remaining, slot, leftovers = []}) {
  return MEAL_IDEAS
    .filter(([,kcal,,time,source,plant,,needed]) => source === mode &&
      (!vegetarian || plant) && time <= minutes && (remaining === null || kcal <= remaining) &&
      (!needed || needed.every(item => leftovers.includes(item))))
    .map(([name,kcal,portion,time,,,mealSlot]) => ({name,kcal,portion,time,mealSlot}))
    .sort((a,b) => {
      const preference = item => item.mealSlot === slot ? 0 : !item.mealSlot ? 1 : 2;
      return preference(a) - preference(b) || b.kcal - a.kcal;
    })
    .slice(0,3);
}
