import ffCheeseburger from '../assets/images/ff_01_cheeseburger.webp';
import ffPepperoniPizza from '../assets/images/ff_02_pepperoni_pizza.webp';
import ffFrenchFries from '../assets/images/ff_03_french_fries.webp';
import ffHotDog from '../assets/images/ff_04_hot_dog.webp';
import ffFriedChicken from '../assets/images/ff_05_fried_chicken.webp';
import ffBuffaloWings from '../assets/images/ff_06_buffalo_wings.webp';
import ffOnionRings from '../assets/images/ff_07_onion_rings.webp';
import ffStreetTacos from '../assets/images/ff_08_street_tacos.webp';
import ffChickenBurrito from '../assets/images/ff_09_chicken_burrito.webp';
import ffChickenQuesadilla from '../assets/images/ff_10_chicken_quesadilla.webp';
import ffChickenWrap from '../assets/images/ff_11_chicken_wrap.webp';
import ffClubSandwich from '../assets/images/ff_12_club_sandwich.webp';
import ffSubSandwich from '../assets/images/ff_13_sub_sandwich.webp';
import ffChocolateShake from '../assets/images/ff_14_chocolate_shake.webp';
import ffGlazedDonut from '../assets/images/ff_15_glazed_donut.webp';

export interface CatalogImageItem {
  id: string;
  url: string;
  cleanUrl: string;
  sourcePageUrl?: string;
  alt: string;
  originalBytes?: number;
  compressedBytes?: number;
  savedPercent?: number;
}

/**
 * 15 locally bundled CC0 Public Domain fast-food product photos
 * shared across Desktop (DualCatalogShowcase) and Mobile (MobileCatalogCarousel).
 */
export const CATALOG_SAMPLE_IMAGES: CatalogImageItem[] = [
  {
    id: 'cheeseburger',
    url: ffCheeseburger,
    cleanUrl: 'https://cdn.botvexapi.com/cheeseburger-fries.jpg',
    sourcePageUrl:
      'https://www.rawpixel.com/image/6023344/photo-image-public-domain-food-hamburger',
    alt: 'Classic cheeseburger platter with shoestring fries',
  },
  {
    id: 'pepperoni-pizza',
    url: ffPepperoniPizza,
    cleanUrl: 'https://cdn.botvexapi.com/pepperoni-pizza.jpg',
    sourcePageUrl:
      'https://commons.wikimedia.org/w/index.php?curid=162172587',
    alt: 'Hot pepperoni pizza slices fresh from the oven',
  },
  {
    id: 'french-fries',
    url: ffFrenchFries,
    cleanUrl: 'https://cdn.botvexapi.com/crispy-french-fries.jpg',
    sourcePageUrl:
      'https://commons.wikimedia.org/w/index.php?curid=113264465',
    alt: 'Golden crispy salted french fries',
  },
  {
    id: 'hot-dog',
    url: ffHotDog,
    cleanUrl: 'https://cdn.botvexapi.com/loaded-hot-dog.jpg',
    sourcePageUrl: 'https://wordpress.org/photos/photo/5726a0bdde/',
    alt: 'Loaded hot dog in sesame bun with fries and sauces',
  },
  {
    id: 'fried-chicken',
    url: ffFriedChicken,
    cleanUrl: 'https://cdn.botvexapi.com/crispy-fried-chicken.jpg',
    sourcePageUrl: 'https://commons.wikimedia.org/w/index.php?curid=61659983',
    alt: 'Crispy southern fried chicken served in baskets',
  },
  {
    id: 'buffalo-wings',
    url: ffBuffaloWings,
    cleanUrl: 'https://cdn.botvexapi.com/buffalo-chicken-wings.jpg',
    sourcePageUrl:
      'https://www.flickr.com/photos/7633518@N08/55174138176',
    alt: 'Spicy glazed buffalo chicken wings with ranch dip',
  },
  {
    id: 'onion-rings',
    url: ffOnionRings,
    cleanUrl: 'https://cdn.botvexapi.com/crispy-onion-rings.jpg',
    sourcePageUrl: 'https://wordpress.org/photos/photo/3586aa90d6/',
    alt: 'Golden battered onion rings with dipping sauce',
  },
  {
    id: 'street-tacos',
    url: ffStreetTacos,
    cleanUrl: 'https://cdn.botvexapi.com/street-tacos.jpg',
    sourcePageUrl: 'https://stocksnap.io/photo/mexican-tacos-UPG7YS3LGW',
    alt: 'Mexican street tacos with fresh cilantro, onion, and lime',
  },
  {
    id: 'chicken-burrito',
    url: ffChickenBurrito,
    cleanUrl: 'https://cdn.botvexapi.com/grilled-chicken-burrito.jpg',
    sourcePageUrl:
      'https://commons.wikimedia.org/w/index.php?curid=113332258',
    alt: 'Grilled chicken burrito served with fresh lime wedges',
  },
  {
    id: 'chicken-quesadilla',
    url: ffChickenQuesadilla,
    cleanUrl: 'https://cdn.botvexapi.com/chicken-quesadilla.jpg',
    sourcePageUrl: 'https://commons.wikimedia.org/w/index.php?curid=41349883',
    alt: 'Toasted chicken quesadilla with guacamole and pico de gallo',
  },
  {
    id: 'chicken-wrap',
    url: ffChickenWrap,
    cleanUrl: 'https://cdn.botvexapi.com/chicken-shawarma-wrap.jpg',
    sourcePageUrl:
      'https://commons.wikimedia.org/w/index.php?curid=130489661',
    alt: 'Roasted chicken wrap rolled in toasted flatbread',
  },
  {
    id: 'club-sandwich',
    url: ffClubSandwich,
    cleanUrl: 'https://cdn.botvexapi.com/triple-club-sandwich.jpg',
    sourcePageUrl:
      'https://www.flickr.com/photos/28764274@N03/28803796215',
    alt: 'Triple-decker club sandwich with bacon, turkey, and tomato',
  },
  {
    id: 'sub-sandwich',
    url: ffSubSandwich,
    cleanUrl: 'https://cdn.botvexapi.com/loaded-sub-sandwich.jpg',
    sourcePageUrl:
      'https://commons.wikimedia.org/w/index.php?curid=116894550',
    alt: 'Loaded cold cut submarine sandwich with crisp vegetables',
  },
  {
    id: 'chocolate-shake',
    url: ffChocolateShake,
    cleanUrl: 'https://cdn.botvexapi.com/chocolate-milkshake.jpg',
    sourcePageUrl:
      'https://www.rawpixel.com/image/5924486/photo-image-public-domain-free-drink',
    alt: 'Chocolate milkshake topped with whipped cream and chocolate curls',
  },
  {
    id: 'glazed-donut',
    url: ffGlazedDonut,
    cleanUrl: 'https://cdn.botvexapi.com/glazed-donut.jpg',
    sourcePageUrl: 'https://stocksnap.io/photo/glazed-donut-BELCASR7PK',
    alt: 'Sugar-glazed donut served fresh on wooden board',
  },
];
