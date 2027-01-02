// All words, colours and contact details for the site live here.
export const contact = {
  hotline: { label: '077 074 5205', tel: '+94770745205' },
  care: { label: '0766 560 205', tel: '+94766560205' },
  email: 'sisilrowater@gmail.com',
  address: 'Potawa, Godawela, Omalpe, Sri Lanka',
};

export const hero = {
  title: ['Every kind', 'of cold.'],
  line: 'Seven Rista soft drinks and drinking water, from Omalpe, Sri Lanka.',
  cue: 'Scroll to pour',
  alt: 'The whole Rista family: RGB, Cream Soda, Cola, Orange, Prite, Risto, Soda and Rista Water on wet stone with splashing water',
};

export const about = {
  title: 'Bottled in Omalpe.',
  story: 'We’re Sisilro Beverages. We make seven Rista soft drinks and bottle the water that sits beside them. Seven anniversaries in, we’re still looking for the next town to cool down.',
  facts: [['Our brands', 'Rista and Sisilro'], ['Find us', 'Potawa, Godawela, Omalpe'], ['Water registration', 'Health Ministry CFA/BW/285/2021-12']],
  photos: [
    { src: '/scenes/about.webp', width: 770, height: 530, alt: 'Sisilro water and Rista Cream Soda bottles set out along a table at our sixth anniversary', note: 'Our sixth anniversary.' },
    { src: '/scenes/mugs.webp', width: 930, height: 530, alt: 'Two white mugs printed for the day, one with the Sisilro sixth anniversary logo and one with a Sinhala message', note: 'The mugs we made for the day.' },
  ],
};

export const stock = {
  title: 'Put Rista in your town.',
  lead: 'We’re looking for distributors to carry Rista and Sisilro into more places. Here’s what you’ll need.',
  needs: [['Bank guarantee', 'An adequate one'], ['Staff, warehouse and vehicle', 'To store and deliver'], ['FMCG distribution experience', 'An added advantage']],
};

// The bottle stands in for the "I" between the two halves of each word.
// glow = the drink's own light, used for the lettering, the pour and the buttons.
export const scenes = [
  { id: 'orange', name: 'Orange', word: ['JU', 'CY'], glow: '#ff8a1f', line: 'The loud one. Straight from the ice box.' },
  { id: 'cola', name: 'Cola', word: ['CH', 'LL'], glow: '#f0303a', line: 'Dark, cold, and gone before the ice melts.' },
  { id: 'cream-soda', name: 'Cream Soda', word: ['SW', 'RL'], glow: '#ffc53d', line: 'The golden one everybody reaches for first.' },
  { id: 'prite', name: 'Prite', word: ['TW', 'ST'], glow: '#5fe07a', line: 'Clear, sharp and green, for two in the afternoon.' },
  { id: 'risto', name: 'Risto', word: ['SM', 'LE'], glow: '#ff4f8b', line: 'Bright red and ready for the birthday table.' },
  { id: 'rgb', name: 'RGB', word: ['SP', 'CE'], glow: '#f0a04b', line: 'Ginger heat that catches up with you.' },
  { id: 'soda', name: 'Soda', word: ['CR', 'SP'], glow: '#cfe3f5', line: 'Nothing but fizz. Drink it plain or mix it.' },
  { id: 'water', name: 'Rista Water', word: ['DR', 'NK'], glow: '#8fdcff', line: 'Bottled drinking water. Health Ministry Reg. No. CFA/BW/285/2021-12.' },
];
