import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const categories = ['All Categories', 'Agriculture', 'Arts & crafts', 'Food', 'Home', 'Services', 'Technology', 'Other'];
const services = [
  {
    title: 'Social Media Management',
    description: 'Build an active community with thoughtful content and consistent publishing.',
    image: '/images/services/social-media.jpg',
    imageAlt: 'Video play icon representing social media content'
  },
  {
    title: 'Branding & Creative Design',
    description: 'Create a distinctive visual identity that makes your business memorable.',
    image: '/images/services/branding.jpg',
    imageAlt: 'Designer reviewing a visual concept on a laptop and phone'
  },
  {
    title: 'Photography & Videography',
    description: 'Showcase your products, people, and story with professional visuals.',
    image: '/images/services/photography.jpg',
    imageAlt: 'Camera and lenses ready for a photo shoot'
  },
  {
    title: 'Digital Advertising',
    description: 'Reach the right people with focused campaigns designed for results.',
    image: '/images/services/digital-advertising.jpg',
    imageAlt: 'Laptop displaying a digital analytics dashboard'
  },
  {
    title: 'Marketing Strategy & Consulting',
    description: 'Get a practical plan, clear goals, and measurable next steps.',
    image: '/images/services/marketing-strategy.jpg',
    imageAlt: 'Team planning a marketing strategy together'
  },
  {
    title: 'Influencer & Brand Partnerships',
    description: 'Connect with relevant creators and trusted local partners.',
    image: '/images/services/partnerships.jpg',
    imageAlt: 'Creative team collaborating around a table'
  }
];

const audivaServiceOffers = services.map((service, index) => ({
  id: `audiva-service-${index + 1}`,
  title: service.title,
  description: service.description,
  category: 'Services',
  price: 'Request a quote',
  location: 'Kigali, Rwanda',
  contact_email: 'audivamarketingagency@gmail.com',
  image: service.image,
  imageAlt: service.imageAlt,
  isAudivaService: true
}));

const audivaFoodOffers = [
  ['The Hut', 'Restaurant', 'Restaurant and bar in Kacyiru.', 'Kacyiru, Kigali', 'restaurant-dining.jpg', 'Dining'],
  ['Repub Lounge', 'Restaurant', 'Popular dining and lounge experience in Kigali.', 'Kacyiru, Kigali', 'restaurant-table.jpg', 'Dining'],
  ['Pili Pili', 'Restaurant', 'Rooftop dining with views over Kigali.', 'Rebero, Kigali', 'restaurant-rooftop.jpg', 'Dining'],
  ['Brachetto Restaurant', 'Restaurant', 'Italian dining in a relaxed Kigali setting.', 'Kacyiru, Kigali', 'restaurant-table.jpg', 'Dining'],
  ['Meze Fresh', 'Restaurant', 'Fresh Mexican-inspired meals and bowls.', 'Kigali, Rwanda', 'food-spread.jpg', 'Dining'],
  ['Khana Khazana', 'Restaurant', 'Indian cuisine served in Kigali.', 'Kimihurura, Kigali', 'restaurant-dining.jpg', 'Dining'],
  ['Kigali Serena Hotel', 'Hotel', 'Hotel dining, room reservations, conferences, airport transfer, spa, and room service.', 'KN 3 Avenue, Kigali', 'hotel-dining.jpg', 'Hotel Food & Services'],
  ['Kigali Marriott Hotel', 'Hotel', 'International dining, room reservations, conferences, airport transfer, spa, and room service.', 'KN 3 Avenue, Kigali', 'hotel-lounge.jpg', 'Hotel Food & Services'],
  ['Radisson Blu Hotel & Convention Centre', 'Hotel', 'Hotel dining, rooms, conferences, airport transfer, wellness, and room service.', 'KN 1 Avenue, Kigali', 'hotel-dining.jpg', 'Hotel Food & Services'],
  ['Hotel des Mille Collines', 'Hotel', 'Dining, accommodation, events, airport transfer, wellness, and room service.', 'KN 6 Avenue, Kigali', 'hotel-lounge.jpg', 'Hotel Food & Services'],
  ['The Retreat by Heaven', 'Hotel', 'Boutique dining, rooms, events, transfers, spa, and personalized room service.', 'Kigali, Rwanda', 'hotel-dining.jpg', 'Hotel Food & Services'],
  ['Ubumwe Grande Hotel', 'Hotel', 'Hotel dining, rooms, conferences, airport transfer, spa, and room service.', 'KN 1 Road, Kigali', 'hotel-lounge.jpg', 'Hotel Food & Services'],
  ['Heaven Restaurant', 'Restaurant', 'Contemporary dining and curated Kigali hospitality.', 'Kigali, Rwanda', 'restaurant-dining.jpg', 'Dining'],
  ['Poivre Noir', 'Restaurant', 'International cuisine in Kigali.', 'Kigali, Rwanda', 'restaurant-table.jpg', 'Dining'],
  ['Coco Wellness Bar', 'Restaurant', 'Healthy drinks and light dining in Kigali.', 'Kigali, Rwanda', 'food-spread.jpg', 'Dining'],
  ['Fusion Restaurant', 'Restaurant', 'Pan-African and international dining.', 'Kigali, Rwanda', 'restaurant-dining.jpg', 'Dining'],
  ['Burrow Restaurant', 'Restaurant', 'Casual dining and social meals.', 'Kigali, Rwanda', 'restaurant-table.jpg', 'Dining'],
  ['Four Points by Sheraton Kigali', 'Hotel', 'Hotel dining, rooms, events, airport transfer, and guest services.', 'Kigali, Rwanda', 'hotel-lounge.jpg', 'Hotel Food & Services'],
  ['Five To Go', 'Cafe', 'Coffee, baked goods, and casual Kigali dining.', 'Kigali, Rwanda', 'food-spread.jpg', 'Dining'],
  ['Question Coffee', 'Cafe', 'Rwandan specialty coffee and café experience.', 'Kigali, Rwanda', 'food-spread.jpg', 'Dining']
].map(([title, listingType, description, location, image, foodSection], index) => ({
  id: `audiva-food-${index + 1}`,
  title,
  description,
  category: 'Food',
  price: 'View opening hours & menu',
  location,
  listingType,
  foodSection,
  image: `/images/food/${image}`,
  imageAlt: `${title} ${listingType.toLowerCase()} in Kigali`,
  mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, Kigali, Rwanda`)}`,
  isAudivaDirectory: true
}));

const audivaArtsOffers = [
  ['Inema Arts Center', 'Arts center', 'Contemporary African art, exhibitions, workshops, and performances.', 'Kigali, Rwanda', 'art-gallery.jpg'],
  ['Ivuka Arts Kigali', 'Art gallery', 'Original Rwandan art, painting, sculpture, and artist collaborations.', 'Kigali, Rwanda', 'creative-workshop.jpg'],
  ['Niyo Arts Gallery', 'Art gallery', 'Art gallery showcasing Rwandan artists and cultural programs.', 'Kigali, Rwanda', 'art-gallery.jpg'],
  ['Azizi Life', 'Craft collective', 'Handmade baskets, jewelry, decor, and community artisan experiences.', 'Kigali, Rwanda', 'artisan-work.jpg'],
  ['Gahaya Links', 'Craft producer', 'Rwandan handwoven products made by women artisan cooperatives.', 'Rwamagana, Rwanda', 'craft-market.jpg'],
  ['Caplaki Craft Village', 'Craft market', 'Multiple stalls selling traditional crafts, art, carvings, textiles, and souvenirs.', 'Kigali, Rwanda', 'craft-market.jpg'],
  ['Kigali Cultural Village', 'Craft market', 'Local crafts and cultural products in Rwanda.', 'Kigali, Rwanda', 'artisan-work.jpg'],
  ['Rwanda Clothing', 'Fashion & craft', 'Rwandan-inspired fashion and locally made clothing.', 'Kigali, Rwanda', 'creative-workshop.jpg'],
  ['Kigali Canvas', 'Art studio', 'Painting, art workshops, and creative events.', 'Kigali, Rwanda', 'art-gallery.jpg'],
  ['Iris Art Gallery', 'Art gallery', 'Contemporary and traditional Rwandan artwork.', 'Kigali, Rwanda', 'art-gallery.jpg'],
  ['Kigali Artisan Market', 'Craft market', 'Curated handmade crafts and souvenirs.', 'Kigali, Rwanda', 'craft-market.jpg'],
  ['Nyamirambo Women Center', 'Craft collective', 'Craft workshops, textiles, and community-made products.', 'Nyamirambo, Kigali', 'artisan-work.jpg'],
  ['Impundu Craft', 'Craft producer', 'Handmade Rwandan decor and artisan gifts.', 'Kigali, Rwanda', 'craft-market.jpg'],
  ['Abaasa Art', 'Art studio', 'Contemporary art, design, and creative workshops.', 'Kigali, Rwanda', 'creative-workshop.jpg'],
  ['Rwanda Art Museum', 'Museum', 'National art, heritage exhibitions, and cultural displays.', 'Kanombe, Kigali', 'art-gallery.jpg'],
  ['Intore Cultural Village', 'Cultural craft', 'Traditional dance, crafts, and cultural experiences.', 'Kigali, Rwanda', 'artisan-work.jpg'],
  ['Made in Rwanda Gallery', 'Craft gallery', 'Local fashion, decor, art, and Made in Rwanda products.', 'Kigali, Rwanda', 'craft-market.jpg'],
  ['Kigali Creative Arts Studio', 'Creative studio', 'Artist-led classes, exhibitions, and craft sessions.', 'Kigali, Rwanda', 'creative-workshop.jpg'],
  ['Wood & Weave Rwanda', 'Craft producer', 'Handmade woodwork, woven products, and local decor.', 'Rwanda', 'artisan-work.jpg'],
  ['Rwanda Arts & Culture Centre', 'Arts center', 'Community exhibitions, cultural workshops, and creative performances.', 'Kigali, Rwanda', 'art-gallery.jpg']
].map(([title, listingType, description, location, image], index) => ({
  id: `audiva-arts-${index + 1}`,
  title,
  description,
  category: 'Arts & crafts',
  price: 'View opening hours & contact',
  location,
  listingType,
  foodSection: 'Arts & Crafts',
  image: `/images/arts/${image}`,
  imageAlt: `${title} arts and crafts in Rwanda`,
  mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, Rwanda`)}`,
  isAudivaDirectory: true
}));

const audivaHomeOffers = [
  ['Century Real Estate Rwanda', 'Real estate', 'Residential and commercial property sales, rentals, and management.', 'Kigali, Rwanda', 'real-estate.jpg', 'Real Estate'],
  ['Kigali Immo', 'Real estate', 'Property listings, rentals, and real-estate services in Kigali.', 'Kigali, Rwanda', 'property.jpg', 'Real Estate'],
  ['First Rwanda Realty', 'Real estate', 'Real-estate advisory, property sales, rentals, and development.', 'Kigali, Rwanda', 'real-estate.jpg', 'Real Estate'],
  ['Mpore Real Estate', 'Real estate', 'Homes, apartments, land, and commercial property services.', 'Kigali, Rwanda', 'property.jpg', 'Real Estate'],
  ['Rwandan Real Estate Group', 'Real estate', 'Property sales, rentals, and investment opportunities.', 'Kigali, Rwanda', 'real-estate.jpg', 'Real Estate'],
  ['Repub Lounge', 'Bar', 'Dining, drinks, lounge, and nightlife experience.', 'Kacyiru, Kigali', 'nightlife.jpg', 'Bars & Nightlife'],
  ['Pili Pili', 'Bar & restaurant', 'Rooftop bar, dining, and Kigali views.', 'Rebero, Kigali', 'bar.jpg', 'Bars & Nightlife'],
  ['People Cocktail Bar', 'Bar', 'Cocktails and evening entertainment in Kigali.', 'Kigali, Rwanda', 'bar.jpg', 'Bars & Nightlife'],
  ['The Hut', 'Bar & restaurant', 'Restaurant, bar, drinks, and social dining.', 'Kacyiru, Kigali', 'nightlife.jpg', 'Bars & Nightlife'],
  ['Kigali Sky Lounge', 'Bar', 'Panoramic drinks and evening hospitality.', 'Kigali, Rwanda', 'nightlife.jpg', 'Bars & Nightlife'],
  ['Bourbon Bar Kigali', 'Bar', 'Social drinks and casual nightlife.', 'Kigali, Rwanda', 'bar.jpg', 'Bars & Nightlife'],
  ['K-East Rooftop', 'Bar', 'Rooftop dining and drinks.', 'Kigali, Rwanda', 'nightlife.jpg', 'Bars & Nightlife'],
  ['Sundowner Kigali', 'Bar', 'Outdoor drinks and social evenings.', 'Kigali, Rwanda', 'bar.jpg', 'Bars & Nightlife'],
  ['Lemigo Sky Bar', 'Bar', 'Hotel bar and evening drinks.', 'Kigali, Rwanda', 'nightlife.jpg', 'Bars & Nightlife'],
  ['Beverly Hills Apartments', 'Real estate', 'Residential apartments and property rentals.', 'Kigali, Rwanda', 'property.jpg', 'Real Estate'],
  ['Kigali City Properties', 'Real estate', 'Homes, land, apartments, and commercial listings.', 'Kigali, Rwanda', 'real-estate.jpg', 'Real Estate'],
  ['Green Hills Realty', 'Real estate', 'Residential and commercial real-estate services.', 'Rwanda', 'property.jpg', 'Real Estate'],
  ['Aquila Real Estate Rwanda', 'Real estate', 'Property advisory, sales, rentals, and management.', 'Kigali, Rwanda', 'real-estate.jpg', 'Real Estate'],
  ['Rwanda Property Centre', 'Real estate', 'Property search and local real-estate opportunities.', 'Kigali, Rwanda', 'property.jpg', 'Real Estate'],
  ['Habitat Homes Kigali', 'Real estate', 'Residential homes and apartment rentals.', 'Kigali, Rwanda', 'real-estate.jpg', 'Real Estate']
].map(([title, listingType, description, location, image, homeSection], index) => ({
  id: `audiva-home-${index + 1}`,
  title,
  description,
  category: 'Home',
  price: listingType.includes('Real estate') ? 'View properties & contact' : 'View opening hours & menu',
  location,
  listingType,
  homeSection,
  image: `/images/home/${image}`,
  imageAlt: `${title} in Rwanda`,
  mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, Rwanda`)}`,
  isAudivaDirectory: true
}));

const translations = {
  en: {
    login: 'Client Login', marketplace: 'Marketplace', admin: 'Admin Dashboard', contact: 'Contact',
    postOffer: 'Post Seller Offer', heroEyebrow: 'CONNECTING SELLERS & CLIENTS ACROSS RWANDA',
    heroTitle: 'Find Verified Sellers. Close Deals Faster.',
    heroIntro: 'AUDIVA RW bridges trusted Rwandan suppliers, manufacturers, and service providers directly with ready buyers.',
    search: 'Search products, services, or cities (e.g. Kigali, Coffee, Solar)...',
    services: 'Our Services', getInTouch: 'Get in Touch', cart: 'My Cart', submitOrder: 'Submit Order',
    signIn: 'Sign In', register: 'Create Account', adminLogin: 'Administrator Sign In',
    pendingOrders: 'Pending Client Orders', myOrders: 'My Orders', confirm: 'Confirm Order',
    reject: 'Reject Order', addToCart: 'Add to Cart', allCategories: 'All Categories'
  },
  rw: {
    login: 'Kwinjira', marketplace: 'Isoko', admin: 'Ubuyobozi', contact: 'Twandikire',
    postOffer: 'Ohereza itangazo', heroEyebrow: 'DUHUZA ABACURUZI N’ABAKILIYA MU RWANDA',
    heroTitle: 'Shaka abacuruzi bizewe. Korana n’abakiliya vuba.',
    heroIntro: 'AUDIVA RW ihuza abaguzi n’abatanga ibicuruzwa na serivisi bizewe mu Rwanda.',
    search: 'Shakisha ibicuruzwa, serivisi cyangwa aho biri...',
    services: 'Serivisi zacu', getInTouch: 'Twandikire', cart: 'Ikarita yanjye', submitOrder: 'Ohereza commande',
    signIn: 'Injira', register: 'Fungura konti', adminLogin: 'Kwinjira k’ubuyobozi',
    pendingOrders: 'Amabwiriza ategereje kwemezwa', myOrders: 'Amabwiriza yanjye',
    confirm: 'Emeza commande', reject: 'Hakana commande', addToCart: 'Shyira mu ikarita', allCategories: 'Ibyiciro byose'
  },
  fr: {
    login: 'Connexion client', marketplace: 'Marché', admin: 'Administration', contact: 'Contact',
    postOffer: 'Publier une offre', heroEyebrow: 'RELIER VENDEURS ET CLIENTS AU RWANDA',
    heroTitle: 'Trouvez des vendeurs fiables. Concluez plus vite.',
    heroIntro: 'AUDIVA RW met en relation les acheteurs et des fournisseurs et prestataires de confiance au Rwanda.',
    search: 'Rechercher des produits, services ou lieux...',
    services: 'Nos services', getInTouch: 'Contactez-nous', cart: 'Mon panier', submitOrder: 'Envoyer la commande',
    signIn: 'Se connecter', register: 'Créer un compte', adminLogin: 'Connexion administrateur',
    pendingOrders: 'Commandes clients en attente', myOrders: 'Mes commandes',
    confirm: 'Confirmer', reject: 'Refuser', addToCart: 'Ajouter au panier', allCategories: 'Toutes catégories'
  }
};

function orderItems(order) {
  if (Array.isArray(order.items)) return order.items;
  if (typeof order.items === 'string') {
    try {
      const parsed = JSON.parse(order.items);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function statusText(status, language) {
  if (status === 'confirmed') return language === 'fr' ? 'Confirmée' : language === 'rw' ? 'Ryemejwe' : 'Confirmed';
  if (status === 'rejected') return language === 'fr' ? 'Refusée' : language === 'rw' ? 'Ryangwe' : 'Rejected';
  return language === 'fr' ? 'En attente' : language === 'rw' ? 'Ritegereje' : 'Pending';
}

function App() {
  const [language, setLanguage] = useState('en');
  const text = translations[language];
  const [offers, setOffers] = useState([]);
  const [user, setUser] = useState(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [cartIds, setCartIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('audiva.cart') || '[]');
    } catch {
      return [];
    }
  });
  const [orders, setOrders] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [pendingOffers, setPendingOffers] = useState([]);
  const [adminTab, setAdminTab] = useState('orders');
  const [dialog, setDialog] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [authError, setAuthError] = useState('');
  const [pageError, setPageError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const cartOffers = useMemo(
    () => cartIds.map((id) => offers.find((offer) => String(offer.id) === String(id))).filter(Boolean),
    [cartIds, offers]
  );
  const visibleOffers = useMemo(() => {
    const categoryOffers = category === 'Food'
      ? audivaFoodOffers
      : category === 'Services'
        ? audivaServiceOffers
        : category === 'Arts & crafts'
          ? audivaArtsOffers
          : category === 'Home'
            ? audivaHomeOffers
        : [];
    return [...categoryOffers, ...offers].filter((offer) => {
      const matchesCategory = category === 'All Categories' || offer.category === category;
    const term = query.toLowerCase();
    const matchesQuery = !term || [offer.title, offer.description, offer.category, offer.location]
      .some((value) => String(value || '').toLowerCase().includes(term));
      return matchesCategory && matchesQuery;
    });
  }, [category, offers, query]);

  useEffect(() => {
    localStorage.setItem('audiva.cart', JSON.stringify(cartIds));
  }, [cartIds]);

  useEffect(() => {
    let active = true;
    Promise.all([api('/session'), api('/offers')])
      .then(([session, listing]) => {
        if (!active) return;
        setUser(session.user);
        setCsrfToken(session.csrfToken);
        setOffers(listing.offers);
      })
      .catch((error) => {
        if (active) setPageError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setPendingOrders([]);
      return;
    }
    api('/orders').then((result) => setOrders(result.orders)).catch((error) => setPageError(error.message));
    if (user.isAdmin) {
      api('/admin/orders').then((result) => setPendingOrders(result.orders)).catch((error) => setPageError(error.message));
      api('/admin/offers').then((result) => setPendingOffers(result.offers)).catch((error) => setPageError(error.message));
    }
  }, [user]);

  async function searchOffers(event) {
    event.preventDefault();
    setPageError('');
    try {
      const result = await api(`/offers?q=${encodeURIComponent(search.trim())}`);
      setOffers(result.offers);
      setQuery(search.trim());
    } catch (error) {
      setPageError(error.message);
    }
  }

  function addToCart(offer) {
    setCartIds((current) => current.includes(String(offer.id)) ? current : [...current, String(offer.id)]);
    setNotice(`${offer.title} added to your cart.`);
    setTimeout(() => setNotice(''), 2800);
  }

  async function submitAuth(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setAuthError('');
    try {
      const endpoint = authMode === 'register' ? '/auth/register' : '/auth/login';
      const result = await api(endpoint, {
        method: 'POST',
        body: { _csrf: csrfToken, email: form.get('email'), password: form.get('password') }
      });
      setUser(result.user);
      setCsrfToken(result.csrfToken);
      setAuthError('');
      if (dialog === 'admin' && !result.user.isAdmin) {
        setAuthError('This account is not authorized to manage orders.');
      } else {
        setDialog(dialog === 'admin' ? 'admin' : '');
      }
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitOrder() {
    if (!user) {
      setAuthMode('login');
      setDialog('login');
      return;
    }
    setBusy(true);
    setPageError('');
    try {
      await api('/orders', {
        method: 'POST',
        body: { _csrf: csrfToken, offerIds: cartIds }
      });
      setCartIds([]);
      setNotice('Order submitted. You can track its confirmation in My Account.');
      const result = await api('/orders');
      setOrders(result.orders);
      setDialog('account');
    } catch (error) {
      setPageError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function openAdmin() {
    setPageError('');
    if (!user) {
      setAuthMode('login');
      setDialog('admin');
      setAuthError('');
      return;
    }
    if (!user.isAdmin) {
      setAuthMode('login');
      setDialog('admin');
      setAuthError('This account is not authorized to manage orders.');
      return;
    }
    try {
      const [orderResult, offerResult] = await Promise.all([api('/admin/orders'), api('/admin/offers')]);
      setPendingOrders(orderResult.orders);
      setPendingOffers(offerResult.offers);
      setDialog('admin');
    } catch (error) {
      setPageError(error.message);
    }
  }

  async function submitSellerOffer(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setPageError('');
    try {
      await api('/offers', {
        method: 'POST',
        body: {
          _csrf: csrfToken,
          title: form.get('title'),
          description: form.get('description'),
          category: form.get('category'),
          price: form.get('price'),
          location: form.get('location'),
          contactPhone: form.get('contactPhone')
        }
      });
      setDialog('');
      setNotice('Seller offer submitted. It will appear after admin approval.');
    } catch (error) {
      setPageError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function reviewOffer(offerId, status) {
    setBusy(true);
    setPageError('');
    try {
      await api(`/admin/offers/${encodeURIComponent(offerId)}/status`, {
        method: 'POST',
        body: { _csrf: csrfToken, status }
      });
      setPendingOffers((current) => current.filter((offer) => String(offer.id) !== String(offerId)));
      const listing = await api('/offers');
      setOffers(listing.offers);
    } catch (error) {
      setPageError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function reviewOrder(orderId, status) {
    setBusy(true);
    setPageError('');
    try {
      await api(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'POST',
        body: { _csrf: csrfToken, status }
      });
      setPendingOrders((current) => current.filter((order) => String(order.id) !== String(orderId)));
      const refreshed = await api('/orders');
      setOrders(refreshed.orders);
      setNotice(`Order ${orderId} ${status}.`);
    } catch (error) {
      setPageError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await api('/auth/logout', { method: 'POST', body: { _csrf: csrfToken } });
      const session = await api('/session');
      setUser(null);
      setCsrfToken(session.csrfToken);
      setDialog('');
    } catch (error) {
      setPageError(error.message);
    } finally {
      setBusy(false);
    }
  }

  function beginAdminLogin() {
    setAuthMode('login');
    setAuthError('');
    setDialog('admin');
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#" aria-label="AUDIVA home">
          <img className="brand-mark" src="/images/audiva-profile.png" alt="AUDIVA Marketing Agency logo" />
          <span className="brand-name">AUDIVA<small>MARKETING AGENCY</small></span>
        </a>
        <div className="header-actions">
          {user ? (
            <button className="button button-outline" onClick={() => setDialog('account')}>{user.email}</button>
          ) : category === 'Arts & crafts' ? (
            <div className="directory-section">
              <div className="directory-heading"><h3>Rwanda Arts & Crafts</h3><p>A curated selection of galleries, craft cooperatives, markets, and creative businesses across Rwanda.</p></div>
              <div className="offer-grid">
                {visibleOffers.map((offer) => (
                  <article className="offer-card" key={offer.id}>
                    <div className="offer-topline"><span className="offer-tag">{offer.category}</span><span className="offer-location">{offer.location}</span></div>
                    {offer.listingType && <span className="offer-listing-type">{offer.listingType}</span>}
                    {offer.image && <img className="offer-image" src={offer.image} alt={offer.imageAlt} loading="lazy" decoding="async" />}
                    <h3>{offer.title}</h3><p>{offer.description}</p>
                    <div className="offer-bottom"><strong>{offer.price}</strong><a className="button button-accent" href={offer.mapUrl} target="_blank" rel="noreferrer">View on map</a></div>
                  </article>
                ))}
              </div>
            </div>
          ) : category === 'Home' ? (
            <div className="home-directory">
              {[
                ['Real Estate', 'Property agencies and real-estate services across Rwanda.', 'Real Estate'],
                ['Bars & Nightlife', 'Bars and nightlife venues in Rwanda.', 'Bars & Nightlife']
              ].map(([sectionTitle, sectionIntro, sectionKey]) => {
                const sectionOffers = visibleOffers.filter((offer) => offer.homeSection === sectionKey);
                return sectionOffers.length ? (
                  <section className="directory-section" key={sectionKey}>
                    <div className="directory-heading"><h3>{sectionTitle}</h3><p>{sectionIntro}</p></div>
                    <div className="offer-grid">
                      {sectionOffers.map((offer) => (
                        <article className="offer-card" key={offer.id}>
                          <div className="offer-topline"><span className="offer-tag">{offer.category}</span><span className="offer-location">{offer.location}</span></div>
                          {offer.listingType && <span className="offer-listing-type">{offer.listingType}</span>}
                          {offer.image && <img className="offer-image" src={offer.image} alt={offer.imageAlt} loading="lazy" decoding="async" />}
                          <h3>{offer.title}</h3><p>{offer.description}</p>
                          <div className="offer-bottom"><strong>{offer.price}</strong><a className="button button-accent" href={offer.mapUrl} target="_blank" rel="noreferrer">View on map</a></div>
                        </article>
                      ))}
                    </div>
                  </section>
                ) : null;
              })}
            </div>
          ) : (
            <button className="button button-outline" onClick={() => { setAuthMode('login'); setDialog('login'); }}>
              {text.login}
            </button>
          )}
          <div className="language-picker" aria-label="Choose language">
            {['en', 'rw', 'fr'].map((value) => (
              <button key={value} className={language === value ? 'selected' : ''} onClick={() => setLanguage(value)}>{value}</button>
            ))}
          </div>
          <button className="button button-accent" onClick={() => {
            if (!user) { setAuthMode('login'); setDialog('login'); } else setDialog('seller');
          }}>+ {text.postOffer}</button>
        </div>
      </header>

      <nav className="main-nav" aria-label="Main navigation">
        <a href="#marketplace">{text.marketplace}</a>
        <button onClick={openAdmin}>{text.admin}{user?.isAdmin && pendingOrders.length ? ` (${pendingOrders.length})` : ''}</button>
        <a href="#contact">{text.contact}</a>
        <button onClick={() => setDialog('cart')}>{text.cart}{cartIds.length ? ` (${cartIds.length})` : ''}</button>
      </nav>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">{text.heroEyebrow}</span>
            <h1>{text.heroTitle}</h1>
            <p>{text.heroIntro}</p>
            <form className="search-form" onSubmit={searchOffers}>
              <span aria-hidden="true" className="search-icon">⌕</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={text.search} aria-label={text.search} />
              <button type="submit" className="button button-dark">Search</button>
            </form>
            <div className="hero-points">
              <span>Trusted local businesses</span><span>Made for Rwanda</span><span>One community</span>
            </div>
          </div>
          <div className="hero-art" aria-label="AUDIVA connects sellers and buyers">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <span className="art-label">AUDIVA RW / MARKETPLACE</span>
            <p>Good business<br /><strong>starts with<br />a connection.</strong></p>
            <div className="art-foot"><span>KIGALI</span><span>RWANDA</span><span>2026</span></div>
          </div>
        </section>

        <section className="services-section" id="services">
          <div className="section-heading">
            <div><span className="eyebrow">AUDIVA MARKETING AGENCY</span><h2>{text.services}</h2></div>
            <p>Be seen, be heard, and be remembered. We help your brand connect with its audience through strategy, visibility, and growth.</p>
          </div>
          <div className="service-grid">
            {services.map(({ title, description, image, imageAlt }, index) => (
              <article className="service-card" key={title}>
                <div className="service-image">
                  <img src={image} alt={imageAlt} loading="lazy" decoding="async" />
                </div>
                <div className="service-copy">
                  <span className="service-number">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="marketplace-section" id="marketplace">
          <div className="section-heading">
            <div><span className="eyebrow">AUDIVA RW</span><h2>{text.marketplace}</h2></div>
            <p>Discover offers from local sellers and service providers.</p>
          </div>
          <div className="category-row" aria-label="Offer categories">
            {categories.map((item) => (
              <button key={item} className={category === item ? 'category-chip active' : 'category-chip'} onClick={() => setCategory(item)}>
                {item === 'All Categories' ? text.allCategories : item}
              </button>
            ))}
          </div>
          {pageError && <p className="alert" role="alert">{pageError}</p>}
          {loading ? <p className="empty-state">Loading marketplace…</p> : visibleOffers.length ? (
            category === 'Food' ? (
              <div className="food-directory">
                {[
                  ['Restaurant Dining', 'Restaurant dining options in Kigali.', 'Dining'],
                  ['Hotel Food & Services', 'Hotel dining, rooms, events, airport transfer, spa, and room service.', 'Hotel Food & Services']
                ].map(([sectionTitle, sectionIntro, sectionKey]) => {
                  const sectionOffers = visibleOffers.filter((offer) => offer.foodSection === sectionKey);
                  return sectionOffers.length ? (
                    <section className="directory-section" key={sectionKey}>
                      <div className="directory-heading"><h3>{sectionTitle}</h3><p>{sectionIntro}</p></div>
                      <div className="offer-grid">
                        {sectionOffers.map((offer) => (
                <article className="offer-card" key={offer.id}>
                  <div className="offer-topline"><span className="offer-tag">{offer.category}</span><span className="offer-location">{offer.location}</span></div>
                  {offer.listingType && <span className="offer-listing-type">{offer.listingType}</span>}
                  {offer.image && <img className="offer-image" src={offer.image} alt={offer.imageAlt} loading="lazy" decoding="async" />}
                  <h3>{offer.title}</h3>
                  <p>{offer.description}</p>
                  <div className="offer-bottom">
                    <strong>{offer.price || 'Contact for price'}</strong>
                    {offer.isAudivaDirectory
                      ? <a className="button button-accent" href={offer.mapUrl} target="_blank" rel="noreferrer">View on map</a>
                      : offer.isAudivaService
                      ? <a className="button button-accent" href={`mailto:${offer.contact_email}?subject=${encodeURIComponent(`Request: ${offer.title}`)}&body=${encodeURIComponent('Hello AUDIVA, I would like to request more information about this service.')}`}>Request service</a>
                      : <button className="button button-accent" onClick={() => addToCart(offer)}>{text.addToCart}</button>}
                  </div>
                  {offer.contact_phone && <a className="offer-contact-link" href={`tel:${String(offer.contact_phone).replace(/[^\d+]/g, '')}`}>Contact seller</a>}
                </article>
                        ))}
                      </div>
                    </section>
                  ) : null;
                })}
              </div>
            ) : (
              <div className="offer-grid">
                {visibleOffers.map((offer) => (
                  <article className="offer-card" key={offer.id}>
                    <div className="offer-topline"><span className="offer-tag">{offer.category}</span><span className="offer-location">{offer.location}</span></div>
                    {offer.listingType && <span className="offer-listing-type">{offer.listingType}</span>}
                    {offer.image && <img className="offer-image" src={offer.image} alt={offer.imageAlt} loading="lazy" decoding="async" />}
                    <h3>{offer.title}</h3>
                    <p>{offer.description}</p>
                    <div className="offer-bottom">
                      <strong>{offer.price || 'Contact for price'}</strong>
                      {offer.isAudivaDirectory
                        ? <a className="button button-accent" href={offer.mapUrl} target="_blank" rel="noreferrer">View on map</a>
                        : offer.isAudivaService
                        ? <a className="button button-accent" href={`mailto:${offer.contact_email}?subject=${encodeURIComponent(`Request: ${offer.title}`)}&body=${encodeURIComponent('Hello AUDIVA, I would like to request more information about this service.')}`}>Request service</a>
                        : <button className="button button-accent" onClick={() => addToCart(offer)}>{text.addToCart}</button>}
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : (
            <p className="empty-state">{pageError ? 'Marketplace is temporarily unavailable.' : 'No approved offers found. Check back soon.'}</p>
          )}
        </section>

        <section className="contact-section" id="contact">
          <div>
            <span className="eyebrow">AUDIVA MARKETING AGENCY</span>
            <h2>{text.getInTouch}</h2>
            <p>Let’s talk about growing your brand.</p>
          </div>
          <div className="contact-details">
            <div><small>CALL OR WHATSAPP</small><a href="tel:+250781357833">+250 781 357 833</a></div>
            <div><small>EMAIL</small><a href="mailto:audivamarketingagency@gmail.com">audivamarketingagency@gmail.com</a></div>
            <div><small>FIND US</small><a href="https://maps.google.com/?q=Kigali%2C%20Rwanda" target="_blank" rel="noreferrer">Kigali, Rwanda</a></div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="brand brand-small" href="#"><img className="brand-mark" src="/images/audiva-profile.png" alt="" /><span className="brand-name">AUDIVA</span></a>
        <span>AUDIVA RW — Connecting Sellers to Clients Easily in Rwanda. © 2026</span>
        <div className="social-links">
          <a href="https://www.instagram.com/audiva_rw/" target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle className="social-icon-dot" cx="17.5" cy="6.5" r="1" />
            </svg>
          </a>
          <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook" title="Facebook">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path className="facebook-glyph" d="M13.5 21v-8h2.8l.4-3h-3.2V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.4-.1-2.6-.1-2.6 0-4.4 1.6-4.4 4.5V10H7v3h2.8v8h3.7z" />
            </svg>
          </a>
          <a href="https://www.tiktok.com/@1audiva2026" target="_blank" rel="noreferrer" aria-label="TikTok" title="TikTok">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M16 3h3c.2 1.7 1.1 3.2 2.5 4.1v3.2c-1.9-.1-3.8-.9-5.3-2.2v6.2c0 3.2-2.6 5.8-5.8 5.8s-5.8-2.6-5.8-5.8 2.6-5.8 5.8-5.8c.4 0 .8 0 1.2.1v3.4a2.8 2.8 0 1 0 1.2 2.3V3H16z" />
            </svg>
          </a>
        </div>
      </footer>

      {notice && <div className="toast" role="status">{notice}</div>}

      {dialog && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(''); }}>
          <section className={`modal-panel ${dialog === 'admin' || dialog === 'account' || dialog === 'cart' ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <h2 id="modal-title">
                {dialog === 'login' ? text.signIn : dialog === 'register' ? text.register
                  : dialog === 'admin' ? (user?.isAdmin ? text.pendingOrders : text.adminLogin)
                    : dialog === 'cart' ? text.cart : dialog === 'account' ? 'My Account' : 'Post Seller Offer'}
              </h2>
              <button className="close-button" aria-label="Close dialog" onClick={() => { setDialog(''); setAuthError(''); }}>×</button>
            </div>

            {(dialog === 'login' || dialog === 'register' || (dialog === 'admin' && !user?.isAdmin)) && (
              <>
                <p className="modal-intro">{dialog === 'admin' ? 'Sign in with an administrator account to review client orders.' : 'Sign in to your AUDIVA member account.'}</p>
                <form className="stack-form" onSubmit={submitAuth}>
                  <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
                  <label>Password<input name="password" type="password" autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} minLength={authMode === 'register' ? 12 : undefined} required /></label>
                  {authError && <p className="alert" role="alert">{authError}</p>}
                  <button className="button button-dark button-full" disabled={busy}>{busy ? 'Please wait…' : authMode === 'register' ? text.register : text.signIn}</button>
                </form>
                {dialog !== 'admin' && <p className="switch-auth">
                  {authMode === 'register' ? 'Already a member?' : 'New to AUDIVA?'}{' '}
                  <button onClick={() => {
                    const nextMode = authMode === 'register' ? 'login' : 'register';
                    setAuthMode(nextMode);
                    setDialog(nextMode);
                    setAuthError('');
                  }}>
                    {authMode === 'register' ? text.signIn : text.register}
                  </button>
                </p>}
              </>
            )}

            {dialog === 'cart' && (
              <>
                {cartOffers.length ? <ul className="cart-list">
                  {cartOffers.map((offer) => <li key={offer.id}>
                    <div><strong>{offer.title}</strong><small>{offer.price || offer.location}</small></div>
                    <button className="text-button" onClick={() => setCartIds((current) => current.filter((id) => id !== String(offer.id)))}>Remove</button>
                  </li>)}
                </ul> : <p className="empty-state">Your cart is empty. Add an offer from the marketplace to start an order.</p>}
                <button className="button button-dark button-full" onClick={submitOrder} disabled={!cartOffers.length || busy}>
                  {busy ? 'Submitting…' : text.submitOrder}
                </button>
              </>
            )}

            {dialog === 'account' && (
              <>
                <div className="account-summary"><span>Signed in as</span><strong>{user?.email}</strong>
                  <button className="text-button" onClick={signOut} disabled={busy}>Sign out</button>
                </div>
                <h3 className="modal-subheading">{text.myOrders}</h3>
                {orders.length ? <ul className="order-list">{orders.map((order) => (
                  <li key={order.id}>
                    <div><strong>Order #{order.id}</strong><small>{orderItems(order).map((item) => item.title).join(', ')}</small></div>
                    <span className={`status-pill status-${order.status}`}>{statusText(order.status, language)}</span>
                  </li>
                ))}</ul> : <p className="empty-state">You haven’t submitted any orders yet.</p>}
              </>
            )}

            {dialog === 'admin' && user?.isAdmin && (
              <>
                <p className="modal-intro">Review client orders and confirm the ones you can fulfill.</p>
                <div className="admin-tabs">
                  <button className={adminTab === 'orders' ? 'active' : ''} onClick={() => setAdminTab('orders')}>{text.pendingOrders} ({pendingOrders.length})</button>
                  <button className={adminTab === 'offers' ? 'active' : ''} onClick={() => setAdminTab('offers')}>Seller Offers ({pendingOffers.length})</button>
                </div>
                {adminTab === 'orders' && (pendingOrders.length ? <div className="admin-orders">{pendingOrders.map((order) => (
                  <article className="admin-order" key={order.id}>
                    <div className="admin-order-title"><div><strong>Order #{order.id}</strong><span>{order.client_email}</span></div><time>{new Date(order.created_at).toLocaleDateString()}</time></div>
                    <ul>{orderItems(order).map((item) => <li key={item.offerId}><span>{item.title}</span><span>{item.price || item.location}</span></li>)}</ul>
                    <div className="admin-actions">
                      <button className="button button-dark" onClick={() => reviewOrder(order.id, 'confirmed')} disabled={busy}>{text.confirm}</button>
                      <button className="button button-outline" onClick={() => reviewOrder(order.id, 'rejected')} disabled={busy}>{text.reject}</button>
                    </div>
                  </article>
                ))}</div> : <p className="empty-state">There are no client orders waiting for confirmation.</p>)}
                {adminTab === 'offers' && (pendingOffers.length ? <div className="admin-orders">{pendingOffers.map((offer) => (
                  <article className="admin-order" key={offer.id}>
                    <div className="admin-order-title"><div><strong>{offer.title}</strong><span>{offer.seller_email}</span></div><time>{offer.category}</time></div>
                    <p className="admin-offer-description">{offer.description}</p>
                    <div className="admin-actions">
                      <button className="button button-dark" onClick={() => reviewOffer(offer.id, 'approved')} disabled={busy}>Approve</button>
                      <button className="button button-outline" onClick={() => reviewOffer(offer.id, 'rejected')} disabled={busy}>Reject</button>
                    </div>
                  </article>
                ))}</div> : <p className="empty-state">There are no seller offers waiting for review.</p>)}
              </>
            )}

            {dialog === 'seller' && (
              <form className="stack-form seller-form" onSubmit={submitSellerOffer}>
                <p className="modal-intro">Share an offer with local clients. It will appear after admin approval.</p>
                <label>Offer title<input name="title" minLength="3" maxLength="100" required /></label>
                <label>Description<textarea name="description" rows="4" minLength="20" maxLength="2000" required /></label>
                <label>Category<select name="category" required><option value="">Choose a category</option>{categories.slice(1).map((value) => <option value={value} key={value}>{value}</option>)}</select></label>
                <label>Price or offer details<input name="price" maxLength="80" /></label>
                <label>Location<input name="location" minLength="2" maxLength="120" required /></label>
                <label>Contact phone<input name="contactPhone" type="tel" maxLength="25" required /></label>
                {pageError && <p className="alert" role="alert">{pageError}</p>}
                <button className="button button-dark button-full" disabled={busy}>{busy ? 'Submitting…' : 'Submit for Review'}</button>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
