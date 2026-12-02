export function chefConfirmationCopy(locale: 'en' | 'nl') {
  return locale === 'nl' ? [
    'Als hoofdchef doe je zelf de boodschappen voor je gerecht. We vergoeden de volledige kosten.',
    'We nemen vóór het boodschappen doen contact met je op om samen met de andere chefs af te stemmen wat je gaat maken, het budget te bespreken en te kijken welke ingrediënten we al hebben.',
  ] : [
    'As a Main Chef, you buy the groceries for your dish. We reimburse the full cost.',
    'We’ll contact you before you shop to coordinate what you’ll make with the other chefs, discuss the budget and check which ingredients we already have.',
  ];
}
