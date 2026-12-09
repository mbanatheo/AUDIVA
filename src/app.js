const { readFileSync } = require('node:fs');
const path = require('node:path');
const { createHash, randomBytes, timingSafeEqual } = require('node:crypto');
const express = require('express');
const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');
const { hashPassword, isValidEmail, normalizeEmail, verifyPassword } = require('./password');

const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const PgSessionStore = connectPgSimple(session);
const STYLE_VERSION = createHash('sha256')
  .update(readFileSync(path.join(__dirname, '..', 'public', 'style.css')))
  .digest('hex')
  .slice(0, 12);
const LANGUAGES = ['en', 'rw', 'fr'];
const OFFER_CATEGORIES = ['Agriculture', 'Arts & crafts', 'Food', 'Home', 'Services', 'Technology', 'Other'];
const AUDIVA_SERVICE_OFFERS = [
  ['Social Media Management', 'Build an active community with thoughtful content and consistent publishing.', 'social-media.jpg', 'Video play icon representing social media content'],
  ['Branding & Creative Design', 'Create a distinctive visual identity that makes your business memorable.', 'branding.jpg', 'Designer reviewing a visual concept on a laptop and phone'],
  ['Photography & Videography', 'Showcase your products, people, and story with professional visuals.', 'photography.jpg', 'Camera and lenses ready for a photo shoot'],
  ['Digital Advertising', 'Reach the right people with focused campaigns designed for results.', 'digital-advertising.jpg', 'Laptop displaying a digital analytics dashboard'],
  ['Marketing Strategy & Consulting', 'Get a practical plan, clear goals, and measurable next steps.', 'marketing-strategy.jpg', 'Team planning a marketing strategy together'],
  ['Influencer & Brand Partnerships', 'Connect with relevant creators and trusted local partners.', 'partnerships.jpg', 'Creative team collaborating around a table']
].map(([title, description, image, imageAlt], index) => ({
  id: `audiva-service-${index + 1}`,
  title,
  description,
  category: 'Services',
  price: 'Request a quote',
  location: 'Kigali, Rwanda',
  contact_email: 'audivamarketingagency@gmail.com',
  image: `/images/services/${image}`,
  imageAlt,
  isAudivaService: true
}));

const AUDIVA_FOOD_OFFERS = [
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

const AUDIVA_ARTS_OFFERS = [
  ['Inema Arts Center', 'Arts center', 'Contemporary African art, exhibitions, workshops, and performances.', 'Kigali, Rwanda', 'art-gallery.jpg'],
  ['Ivuka Arts Kigali', 'Art gallery', 'Original Rwandan art, painting, sculpture, and artist collaborations.', 'Kigali, Rwanda', 'creative-workshop.jpg'],
  ['Niyo Arts Gallery', 'Art gallery', 'Art gallery showcasing Rwandan artists and cultural programs.', 'Kigali, Rwanda', 'art-gallery.jpg'],
  ['Azizi Life', 'Craft collective', 'Handmade baskets, jewelry, decor, and community artisan experiences.', 'Kigali, Rwanda', 'artisan-work.jpg'],
  ['Gahaya Links', 'Craft producer', 'Rwandan handwoven products made by women artisan cooperatives.', 'Rwamagana, Rwanda', 'craft-market.jpg'],
  ['Caplaki Craft Village', 'Craft market', 'Multiple stalls selling crafts, art, carvings, textiles, and souvenirs.', 'Kigali, Rwanda', 'craft-market.jpg'],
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
  directorySection: 'Arts & Crafts',
  image: `/images/arts/${image}`,
  imageAlt: `${title} arts and crafts in Rwanda`,
  mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, Rwanda`)}`,
  isAudivaDirectory: true
}));

const AUDIVA_HOME_OFFERS = [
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
].map(([title, listingType, description, location, image, directorySection], index) => ({
  id: `audiva-home-${index + 1}`,
  title,
  description,
  category: 'Home',
  price: listingType === 'Real estate' ? 'View properties & contact' : 'View opening hours & menu',
  location,
  listingType,
  directorySection,
  image: `/images/home/${image}`,
  imageAlt: `${title} in Rwanda`,
  mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, Rwanda`)}`,
  isAudivaDirectory: true
}));
const COPY = {
  en: {
    memberAccess: 'Member access', language: 'Language', services: 'Services', marketplace: 'Marketplace',
    contact: 'Contact', clientLogin: 'Client Login', myAccount: 'My Account', postOffer: 'Post Seller Offer',
    adminDashboard: 'Admin Dashboard', footer: 'Strategy. Visibility. Growth.',
    heroEyebrow: 'MARKETING FOR AMBITIOUS BRANDS', heroOne: 'Get seen.', heroTwo: 'Get chosen.',
    heroDescription: 'We help businesses in Rwanda build a clear identity, reach the right people, and turn attention into lasting growth.',
    artLine: 'Ideas into', artLineTwo: 'impact.', artStrategy: 'STRATEGY', artCreativity: 'CREATIVITY', artGrowth: 'GROWTH',
    exploreServices: 'Explore our services', talk: "Let's talk", locationTag: 'KIGALI, RWANDA / BUILT FOR WHAT IS NEXT',
    whatWeDo: 'WHAT WE DO', servicesTitle: 'Make your next move count.',
    servicesIntro: 'From the first idea to the final result, we bring the right pieces together to help your brand move forward.',
    socialTitle: 'Social media', socialText: 'Thoughtful content and consistent publishing that build a real connection with your audience.',
    brandTitle: 'Brand identity', brandText: 'A distinctive look and clear voice that make your business easy to recognize and remember.',
    photoTitle: 'Photo & video', photoText: 'Professional visuals that tell your story and show the value behind what you do.',
    adsTitle: 'Digital advertising', adsText: 'Focused campaigns that put your offer in front of the people most likely to care.',
    strategyTitle: 'Marketing strategy', strategyText: 'A practical plan, clear priorities, and measurable steps for sustainable growth.',
    partnershipTitle: 'Brand partnerships', partnershipText: 'Relevant creator and business collaborations that help your brand reach new audiences.',
    contactEyebrow: "LET'S BUILD SOMETHING", contactTitle: 'Your next chapter starts with a conversation.',
    contactIntro: 'Tell us what you are working on. We would love to hear from you.',
    callWhatsapp: 'CALL OR WHATSAPP', whatsapp: 'WhatsApp', email: 'EMAIL', findUs: 'FIND US',
    marketplaceTitle: 'AUDIVA Marketplace', marketplaceIntro: 'Discover offers from local sellers and service providers.',
    searchPlaceholder: 'Search offers, categories, or locations', search: 'Search', noOffers: 'No approved offers found yet.',
    offerPrice: 'Price / offer', offerLocation: 'Location', sellerContact: 'Contact seller',
    offerPageTitle: 'Post a seller offer', offerPageIntro: 'Share an offer with the AUDIVA community. It will appear after admin approval.',
    offerName: 'Offer title', offerDescription: 'Description', category: 'Category', chooseCategory: 'Choose a category',
    price: 'Price or offer details', location: 'Location', phone: 'Contact phone', submitOffer: 'Submit for review',
    accountRequired: 'Sign in to post a seller offer.', offerSaved: 'Your offer was submitted and is waiting for approval.',
    invalidOffer: 'Check the title, description, category, location, and phone number, then try again.',
    notAuthorized: 'You do not have permission to access this page.',
    adminTitle: 'Admin dashboard', adminIntro: 'Review marketplace offers before they become public.',
    pendingOffers: 'Pending offers', noPending: 'There are no offers waiting for review.',
    approve: 'Approve', reject: 'Reject', accountTitle: 'Your account', accountSignedIn: 'You are signed in.',
    accountOffers: 'Your seller offers', noAccountOffers: 'You have not submitted any offers yet.',
    statusPending: 'Pending review', statusApproved: 'Approved', statusRejected: 'Not approved',
    signOut: 'Sign out', portal: 'AUDIVA MEMBER PORTAL', registerTitle: 'Create account', signInTitle: 'Sign in',
    signInDescription: 'Sign in to your AUDIVA account.', registerDescription: 'Join the AUDIVA member portal.',
    emailAddress: 'Email address', password: 'Password', minPassword: 'Use at least 12 characters.',
    signInButton: 'Sign in', registerButton: 'Create account', newTo: 'New to AUDIVA?', alreadyRegistered: 'Already registered?',
    createAccountLink: 'Create an account', signInLink: 'Sign in', badCredentials: 'Email or password is incorrect.',
    badRegistration: 'Enter a valid email address and a password of at least 12 characters.',
    duplicateAccount: 'That account could not be created. If you have an account, sign in instead.',
    cart: 'Cart', addToCart: 'Add to cart', cartTitle: 'Your order', cartEmpty: 'Your cart is empty.',
    submitOrder: 'Submit order', remove: 'Remove', orderSubmitted: 'Your order was submitted and is waiting for admin confirmation.',
    orders: 'Your orders', noOrders: 'You have not submitted any orders yet.',
    pendingOrders: 'Pending orders', noPendingOrders: 'There are no orders waiting for confirmation.',
    confirmOrder: 'Confirm', rejectOrder: 'Reject', orderConfirmed: 'Confirmed', orderRejected: 'Rejected',
    allCategories: 'All Categories', categoryAgriculture: 'Agriculture', categoryArts: 'Arts & crafts', categoryFood: 'Food',
    categoryHome: 'Home', categoryServices: 'Services', categoryTechnology: 'Technology', categoryOther: 'Other'
  },
  rw: {
    memberAccess: 'Kwinjira kuri konti', language: 'Ururimi', services: 'Serivisi', marketplace: 'Isoko',
    contact: 'Twandikire', clientLogin: 'Kwinjira', myAccount: 'Konti yanjye', postOffer: 'Ohereza itangazo',
    adminDashboard: 'Ubuyobozi', footer: 'Ingamba. Kumenyekana. Iterambere.',
    heroEyebrow: 'Kwamamaza ku bigo bifite intego', heroOne: 'Menyesha abantu.', heroTwo: 'Utoranywe.',
    heroDescription: 'Dufasha ubucuruzi bwo mu Rwanda kugira umwirondoro usobanutse, kugera ku bakiliya babwo no gukura.',
    artLine: 'Ibitekerezo bihinduka', artLineTwo: 'iterambere.', artStrategy: 'INGAMBA', artCreativity: 'UBUHANGA', artGrowth: 'ITERAMBERE',
    exploreServices: 'Reba serivisi zacu', talk: 'Tuganire', locationTag: 'KIGALI, RWANDA / EJO HAZAZA',
    whatWeDo: 'IBYO DUKORA', servicesTitle: 'Intambwe yawe ikurikira ni ingenzi.',
    servicesIntro: 'Duhuza ibitekerezo, ubuhanzi n’ingamba kugira ngo ubucuruzi bwawe butere imbere.',
    socialTitle: 'Imbuga nkoranyambaga', socialText: 'Dutegura ubutumwa buhoraho bufasha kubaka umubano n’abakiriya bawe.',
    brandTitle: 'Umwirondoro w’ikigo', brandText: 'Dufasha ikigo kugira isura n’ubutumwa byihariye byibukwa.',
    photoTitle: 'Amafoto na videwo', photoText: 'Amashusho meza agaragaza inkuru n’agaciro k’ibyo ukora.',
    adsTitle: 'Kwamamaza kuri murandasi', adsText: 'Kwamamaza kugera ku bantu bashobora gukenera serivisi cyangwa ibicuruzwa byawe.',
    strategyTitle: 'Ingamba zo kwamamaza', strategyText: 'Gahunda ifatika, iby’ingenzi n’intambwe zipimika zo gukura.',
    partnershipTitle: 'Ubufatanye bw’ibirango', partnershipText: 'Duhuza ikigo cyawe n’abahanzi n’ibindi bigo bigufasha kumenyekana.',
    contactEyebrow: 'DUKORANE', contactTitle: 'Intambwe nshya itangirira ku kiganiro.',
    contactIntro: 'Tubwire ibyo uteganya. Twishimiye kuganira nawe.',
    callWhatsapp: 'HAMAGARA CYANGWA WHATSAPP', whatsapp: 'WhatsApp', email: 'IMELI', findUs: 'AHO TURI',
    marketplaceTitle: 'Isoko rya AUDIVA', marketplaceIntro: 'Reba ibicuruzwa na serivisi bitangwa n’abacuruzi bo mu karere.',
    searchPlaceholder: 'Shakisha ibicuruzwa, serivisi cyangwa aho biri', search: 'Shakisha', noOffers: 'Nta matangazo yemejwe arahari.',
    offerPrice: 'Igiciro / ibisobanuro', offerLocation: 'Aho biri', sellerContact: 'Twandikire umucuruzi',
    offerPageTitle: 'Ohereza itangazo ry’igicuruzwa', offerPageIntro: 'Sangiza abandi ibyo utanga. Itangazo rizagaragara rimaze kwemezwa.',
    offerName: 'Izina ry’itangazo', offerDescription: 'Ibisobanuro', category: 'Icyiciro', chooseCategory: 'Hitamo icyiciro',
    price: 'Igiciro cyangwa ibisobanuro', location: 'Aho giherereye', phone: 'Telefoni yo kuguhamagara', submitOffer: 'Ohereza ngo risuzumwe',
    accountRequired: 'Injira kugira ngo wohereze itangazo.', offerSaved: 'Itangazo ryawe ryoherejwe; ritegereje kwemezwa.',
    invalidOffer: 'Reba izina, ibisobanuro, icyiciro, aho giherereye na telefoni, wongere ugerageze.',
    notAuthorized: 'Ntabwo wemerewe kureba uru rupapuro.',
    adminTitle: 'Ubuyobozi', adminIntro: 'Suzuma amatangazo mbere y’uko agaragara ku isoko.',
    pendingOffers: 'Amatangazo ategereje', noPending: 'Nta matangazo ategereje gusuzumwa.',
    approve: 'Emeza', reject: 'Hakana', accountTitle: 'Konti yawe', accountSignedIn: 'Winjiye muri konti yawe.',
    accountOffers: 'Amatangazo yawe', noAccountOffers: 'Nta matangazo urashyiraho.',
    statusPending: 'Ritegereje gusuzumwa', statusApproved: 'Ryemejwe', statusRejected: 'Nti ryemejwe',
    signOut: 'Sohoka', portal: 'KONTI Y’ABANYAMURYANGO BA AUDIVA', registerTitle: 'Fungura konti', signInTitle: 'Injira',
    signInDescription: 'Injira muri konti yawe ya AUDIVA.', registerDescription: 'Fungura konti ya AUDIVA.',
    emailAddress: 'Imeli', password: 'Ijambo ry’ibanga', minPassword: 'Koresha inyuguti nibura 12.',
    signInButton: 'Injira', registerButton: 'Fungura konti', newTo: 'Nta konti ufite?', alreadyRegistered: 'Usanzwe ufite konti?',
    createAccountLink: 'Fungura konti', signInLink: 'Injira', badCredentials: 'Imeli cyangwa ijambo ry’ibanga si byo.',
    badRegistration: 'Shyiramo imeli yemewe n’ijambo ry’ibanga rifite inyuguti nibura 12.',
    duplicateAccount: 'Konti ntiyashoboye gufungurwa. Niba usanzwe uyifite, injira.',
    allCategories: 'Ibyiciro byose', categoryAgriculture: 'Ubuhinzi', categoryArts: 'Ubukorikori', categoryFood: 'Ibiribwa',
    categoryHome: 'Urugo', categoryServices: 'Serivisi', categoryTechnology: 'Ikoranabuhanga', categoryOther: 'Ibindi'
  },
  fr: {
    memberAccess: 'Espace membre', language: 'Langue', services: 'Services', marketplace: 'Marché',
    contact: 'Contact', clientLogin: 'Connexion client', myAccount: 'Mon compte', postOffer: 'Publier une offre',
    adminDashboard: 'Administration', footer: 'Stratégie. Visibilité. Croissance.',
    heroEyebrow: 'LE MARKETING POUR LES MARQUES AMBITIEUSES', heroOne: 'Soyez visible.', heroTwo: 'Faites la différence.',
    heroDescription: 'Nous aidons les entreprises au Rwanda à affirmer leur identité, toucher les bonnes personnes et se développer durablement.',
    artLine: 'Des idées à', artLineTwo: 'l’impact.', artStrategy: 'STRATÉGIE', artCreativity: 'CRÉATIVITÉ', artGrowth: 'CROISSANCE',
    exploreServices: 'Découvrir nos services', talk: 'Parlons-en', locationTag: 'KIGALI, RWANDA / TOURNÉS VERS DEMAIN',
    whatWeDo: 'NOS SERVICES', servicesTitle: 'Faites compter votre prochain projet.',
    servicesIntro: 'Nous réunissons stratégie et créativité pour accompagner le développement de votre marque.',
    socialTitle: 'Réseaux sociaux', socialText: 'Des contenus réfléchis et réguliers pour créer un vrai lien avec votre audience.',
    brandTitle: 'Identité de marque', brandText: 'Une identité visuelle et une voix distinctives qui rendent votre entreprise mémorable.',
    photoTitle: 'Photo et vidéo', photoText: 'Des visuels professionnels qui racontent votre histoire et montrent votre valeur.',
    adsTitle: 'Publicité numérique', adsText: 'Des campagnes ciblées pour présenter votre offre aux personnes concernées.',
    strategyTitle: 'Stratégie marketing', strategyText: 'Un plan concret, des priorités claires et des étapes mesurables pour progresser.',
    partnershipTitle: 'Partenariats de marque', partnershipText: 'Des collaborations pertinentes pour faire découvrir votre marque à de nouveaux publics.',
    contactEyebrow: 'CONSTRUISONS ENSEMBLE', contactTitle: 'Votre prochain chapitre commence par une conversation.',
    contactIntro: 'Parlez-nous de votre projet. Nous serons ravis d’échanger avec vous.',
    callWhatsapp: 'APPEL OU WHATSAPP', whatsapp: 'WhatsApp', email: 'E-MAIL', findUs: 'NOUS TROUVER',
    marketplaceTitle: 'Marché AUDIVA', marketplaceIntro: 'Découvrez les offres des vendeurs et prestataires locaux.',
    searchPlaceholder: 'Rechercher des offres, catégories ou lieux', search: 'Rechercher', noOffers: 'Aucune offre approuvée pour le moment.',
    offerPrice: 'Prix / offre', offerLocation: 'Lieu', sellerContact: 'Contacter le vendeur',
    offerPageTitle: 'Publier une offre', offerPageIntro: 'Présentez votre offre à la communauté AUDIVA. Elle sera visible après validation.',
    offerName: 'Titre de l’offre', offerDescription: 'Description', category: 'Catégorie', chooseCategory: 'Choisir une catégorie',
    price: 'Prix ou détails de l’offre', location: 'Lieu', phone: 'Téléphone de contact', submitOffer: 'Envoyer pour validation',
    accountRequired: 'Connectez-vous pour publier une offre.', offerSaved: 'Votre offre a été envoyée et attend une validation.',
    invalidOffer: 'Vérifiez le titre, la description, la catégorie, le lieu et le téléphone, puis réessayez.',
    notAuthorized: 'Vous n’êtes pas autorisé à accéder à cette page.',
    adminTitle: 'Administration', adminIntro: 'Examinez les offres avant leur publication sur le marché.',
    pendingOffers: 'Offres en attente', noPending: 'Aucune offre en attente de validation.',
    approve: 'Approuver', reject: 'Refuser', accountTitle: 'Votre compte', accountSignedIn: 'Vous êtes connecté.',
    accountOffers: 'Vos offres', noAccountOffers: 'Vous n’avez pas encore publié d’offre.',
    statusPending: 'En attente', statusApproved: 'Approuvée', statusRejected: 'Non approuvée',
    signOut: 'Se déconnecter', portal: 'ESPACE MEMBRE AUDIVA', registerTitle: 'Créer un compte', signInTitle: 'Connexion',
    signInDescription: 'Connectez-vous à votre compte AUDIVA.', registerDescription: 'Rejoignez le portail membre AUDIVA.',
    emailAddress: 'Adresse e-mail', password: 'Mot de passe', minPassword: 'Utilisez au moins 12 caractères.',
    signInButton: 'Se connecter', registerButton: 'Créer un compte', newTo: 'Nouveau sur AUDIVA?', alreadyRegistered: 'Déjà inscrit?',
    createAccountLink: 'Créer un compte', signInLink: 'Se connecter', badCredentials: 'E-mail ou mot de passe incorrect.',
    badRegistration: 'Saisissez une adresse e-mail valide et un mot de passe de 12 caractères minimum.',
    duplicateAccount: 'Impossible de créer ce compte. Si vous avez déjà un compte, connectez-vous.',
    allCategories: 'Toutes catégories', categoryAgriculture: 'Agriculture', categoryArts: 'Artisanat', categoryFood: 'Alimentation',
    categoryHome: 'Maison', categoryServices: 'Services', categoryTechnology: 'Technologie', categoryOther: 'Autre'
  }
};

function languageFor(req) {
  const cookies = req.get('Cookie') || '';
  const match = /(?:^|;\s*)audiva\.lang=(en|rw|fr)(?:;|$)/.exec(cookies);
  return match ? match[1] : 'en';
}

function safeReturnTo(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) {
    return '/';
  }
  return value;
}

function text(language, key) {
  return COPY[language] && COPY[language][key] ? COPY[language][key] : COPY.en[key] || key;
}

function languageLinks(language, returnTo) {
  const target = encodeURIComponent(returnTo || '/');
  return `<nav class="language-switch" aria-label="${escapeHtml(text(language, 'language'))}">
    ${LANGUAGES.map((code) => `<a href="/language/${code}?returnTo=${target}"${code === language ? ' aria-current="true"' : ''}>${code.toUpperCase()}</a>`).join('')}
  </nav>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function page(title, content, { bodyClass = '', headerNote, description = 'AUDIVA member account', language = 'en', returnTo = '/' } = {}) {
  return `<!doctype html>
<html lang="${escapeHtml(language)}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${escapeHtml(description)}">
    <title>${escapeHtml(title)} | AUDIVA</title>
    <link rel="stylesheet" href="/style.css?v=${STYLE_VERSION}">
  </head>
  <body class="${escapeHtml(bodyClass)}">
    <header class="topbar"><a class="brand" href="/"><img class="brand-mark" src="/images/audiva-profile.png" alt=""><span class="brand-name">AUDIVA</span></a><div class="topbar-tools"><span class="topbar-note">${escapeHtml(headerNote || text(language, 'memberAccess'))}</span>${languageLinks(language, returnTo)}</div></header>
    <main>${content}</main>
    <footer class="site-footer">
      <span>${escapeHtml(text(language, 'footer'))}</span>
      <nav class="social-links" aria-label="Social media">
        <a href="https://www.instagram.com/audiva_rw/" target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle class="social-icon-dot" cx="17.5" cy="6.5" r="1"></circle></svg>
        </a>
        <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook" title="Facebook">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="facebook-glyph" d="M13.5 21v-8h2.8l.4-3h-3.2V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.4-.1-2.6-.1-2.6 0-4.4 1.6-4.4 4.5V10H7v3h2.8v8h3.7z"></path></svg>
        </a>
        <a href="https://www.tiktok.com/@1audiva2026" target="_blank" rel="noreferrer" aria-label="TikTok" title="TikTok">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M16 3h3c.2 1.7 1.1 3.2 2.5 4.1v3.2c-1.9-.1-3.8-.9-5.3-2.2v6.2c0 3.2-2.6 5.8-5.8 5.8s-5.8-2.6-5.8-5.8 2.6-5.8 5.8-5.8c.4 0 .8 0 1.2.1v3.4a2.8 2.8 0 1 0 1.2 2.3V3H16z"></path></svg>
        </a>
      </nav>
    </footer>
  </body>
</html>`;
}

function siteNavigation(language, { signedIn = false, admin = false } = {}) {
  return `<nav class="site-navigation" aria-label="Main navigation">
    <a href="/#services">${escapeHtml(text(language, 'services'))}</a>
    <a href="/marketplace">${escapeHtml(text(language, 'marketplace'))}</a>
    <a href="/#contact">${escapeHtml(text(language, 'contact'))}</a>
    <a class="nav-highlight" href="/offers/new">${escapeHtml(text(language, 'postOffer'))}</a>
    ${admin ? `<a href="/admin">${escapeHtml(text(language, 'adminDashboard'))}</a>` : ''}
    ${signedIn ? `<a href="/cart">${escapeHtml(text(language, 'cart'))}</a>` : ''}
    <a href="${signedIn ? '/account' : '/login'}">${escapeHtml(text(language, signedIn ? 'myAccount' : 'clientLogin'))}</a>
  </nav>`;
}

function landingPage(language, { signedIn = false, admin = false } = {}) {
  const serviceCards = [
    ['socialTitle', 'socialText', 'social-media.jpg', 'Video play icon representing social media content'],
    ['brandTitle', 'brandText', 'branding.jpg', 'Designer reviewing a visual concept on a laptop and phone'],
    ['photoTitle', 'photoText', 'photography.jpg', 'Camera and lenses ready for a photo shoot'],
    ['adsTitle', 'adsText', 'digital-advertising.jpg', 'Laptop displaying a digital analytics dashboard'],
    ['strategyTitle', 'strategyText', 'marketing-strategy.jpg', 'Team planning a marketing strategy together'],
    ['partnershipTitle', 'partnershipText', 'partnerships.jpg', 'Creative team collaborating around a table']
  ];
  return page(text(language, 'servicesTitle'), `<div class="landing-content">
    ${siteNavigation(language, { signedIn, admin })}
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow">${escapeHtml(text(language, 'heroEyebrow'))}</p>
        <h1 id="hero-title">${escapeHtml(text(language, 'heroOne'))}<br><span>${escapeHtml(text(language, 'heroTwo'))}</span></h1>
        <p class="hero-description">${escapeHtml(text(language, 'heroDescription'))}</p>
        <div class="hero-actions">
          <a class="landing-button" href="#services">${escapeHtml(text(language, 'exploreServices'))}</a>
          <a class="hero-text-link" href="#contact">${escapeHtml(text(language, 'talk'))} <span aria-hidden="true">&rarr;</span></a>
        </div>
        <p class="hero-location">${escapeHtml(text(language, 'locationTag'))}</p>
      </div>
      <aside class="hero-art" aria-label="AUDIVA">
        <div class="art-orbit art-orbit-one"></div><div class="art-orbit art-orbit-two"></div>
        <div class="art-caption">AUDIVA / 01</div>
        <p class="art-message">${escapeHtml(text(language, 'artLine'))}<br><strong>${escapeHtml(text(language, 'artLineTwo'))}</strong></p>
        <div class="art-footer"><span>${escapeHtml(text(language, 'artStrategy'))}</span><span>${escapeHtml(text(language, 'artCreativity'))}</span><span>${escapeHtml(text(language, 'artGrowth'))}</span></div>
      </aside>
    </section>
    <section class="services-section" id="services" aria-labelledby="services-title">
      <div class="section-heading"><div><p class="eyebrow">${escapeHtml(text(language, 'whatWeDo'))}</p><h2 id="services-title">${escapeHtml(text(language, 'servicesTitle'))}</h2></div><p>${escapeHtml(text(language, 'servicesIntro'))}</p></div>
      <div class="service-grid">${serviceCards.map(([title, description, image, imageAlt], index) => `<article class="service-card"><div class="service-image"><img src="/images/services/${escapeHtml(image)}" alt="${escapeHtml(imageAlt)}" loading="lazy" decoding="async"></div><span class="service-number">${String(index + 1).padStart(2, '0')}</span><h3>${escapeHtml(text(language, title))}</h3><p>${escapeHtml(text(language, description))}</p></article>`).join('')}</div>
    </section>
    <section class="contact-section" id="contact" aria-labelledby="contact-title">
      <div class="contact-intro"><p class="eyebrow">${escapeHtml(text(language, 'contactEyebrow'))}</p><h2 id="contact-title">${escapeHtml(text(language, 'contactTitle'))}</h2><p>${escapeHtml(text(language, 'contactIntro'))}</p></div>
      <div class="contact-details">
        <div class="contact-item"><span>${escapeHtml(text(language, 'callWhatsapp'))}</span><div class="contact-actions"><a href="tel:+250781357833">+250 781 357 833</a><a href="https://wa.me/250781357833" target="_blank" rel="noopener noreferrer">${escapeHtml(text(language, 'whatsapp'))}</a></div></div>
        <a href="mailto:audivamarketingagency@gmail.com"><span>${escapeHtml(text(language, 'email'))}</span>audivamarketingagency@gmail.com</a>
        <a href="https://www.google.com/maps/search/?api=1&amp;query=Rindiro%2C%20Kibagabaga%2C%20Kimironko%2C%20Gasabo%2C%20Kigali%2C%20Rwanda" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(text(language, 'findUs'))}</span>Kigali, Rwanda</a>
      </div>
    </section>
  </div>`, {
    bodyClass: 'landing-page',
    description: 'AUDIVA helps ambitious brands in Rwanda grow through marketing strategy, creative work, and digital campaigns.',
    language,
    returnTo: '/'
  });
}

function authPage({ title, heading, description, action, submitLabel, switchText, switchHref, switchLabel, email = '', error = '', csrfToken, language = 'en', returnTo = '/' }) {
  const errorBlock = error ? `<p class="form-error" role="alert">${escapeHtml(error)}</p>` : '';
  return page(title, `<section class="card">
    <p class="eyebrow">${escapeHtml(text(language, 'portal'))}</p>
    <h1>${escapeHtml(heading)}</h1>
    <p class="muted">${escapeHtml(description)}</p>
    ${errorBlock}
    <form method="post" action="${action}">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
      <label for="email">${escapeHtml(text(language, 'emailAddress'))}</label>
      <input id="email" name="email" type="email" autocomplete="email" maxlength="254" value="${escapeHtml(email)}" required>
      <label for="password">${escapeHtml(text(language, 'password'))}</label>
      <input id="password" name="password" type="password" autocomplete="${action === '/register' ? 'new-password' : 'current-password'}" minlength="12" maxlength="128" required>
      ${action === '/register' ? `<p class="hint">${escapeHtml(text(language, 'minPassword'))}</p>` : ''}
      <button type="submit">${escapeHtml(submitLabel)}</button>
    </form>
    <p class="switch-link">${escapeHtml(switchText)} <a href="${switchHref}">${escapeHtml(switchLabel)}</a></p>
  </section>`, { language, returnTo });
}

function authenticationPage(req, type, { email = '', errorKey = '' } = {}) {
  const language = languageFor(req);
  const isRegistration = type === 'register';
  return authPage({
    title: text(language, isRegistration ? 'registerTitle' : 'signInTitle'),
    heading: text(language, isRegistration ? 'registerTitle' : 'signInTitle'),
    description: text(language, isRegistration ? 'registerDescription' : 'signInDescription'),
    action: isRegistration ? '/register' : '/login',
    submitLabel: text(language, isRegistration ? 'registerButton' : 'signInButton'),
    switchText: text(language, isRegistration ? 'alreadyRegistered' : 'newTo'),
    switchHref: isRegistration ? '/login' : '/register',
    switchLabel: text(language, isRegistration ? 'signInLink' : 'createAccountLink'),
    email,
    error: errorKey ? text(language, errorKey) : '',
    csrfToken: csrfTokenFor(req),
    language,
    returnTo: req.originalUrl
  });
}

function currentUser(pool, req) {
  if (!req.session.userId) {
    return Promise.resolve(null);
  }
  return pool.query('SELECT id, email FROM users WHERE id = $1', [req.session.userId])
    .then((result) => result.rows[0] || null);
}

function categoryLabel(language, category) {
  const keys = {
    Agriculture: 'categoryAgriculture',
    'Arts & crafts': 'categoryArts',
    Food: 'categoryFood',
    Home: 'categoryHome',
    Services: 'categoryServices',
    Technology: 'categoryTechnology',
    Other: 'categoryOther'
  };
  return text(language, keys[category] || 'categoryOther');
}

function statusLabel(language, status) {
  const keys = { pending: 'statusPending', approved: 'statusApproved', rejected: 'statusRejected' };
  return text(language, keys[status] || 'statusPending');
}

function offerCard(offer, language, { admin = false, signedIn = false, csrfToken = '' } = {}) {
  const phone = String(offer.contact_phone || '').replace(/[^\d+]/g, '');
  const price = offer.price ? `<p class="offer-price"><span>${escapeHtml(text(language, 'offerPrice'))}</span>${escapeHtml(offer.price)}</p>` : '';
  const contact = offer.isAudivaDirectory
    ? `<a class="offer-contact" href="${escapeHtml(offer.mapUrl)}" target="_blank" rel="noreferrer">View on map · ${escapeHtml(offer.listingType)}</a>`
    : offer.isAudivaService
    ? `<a class="offer-contact" href="mailto:${encodeURIComponent(offer.contact_email)}?subject=${encodeURIComponent(`Request: ${offer.title}`)}">${escapeHtml(text(language, 'sellerContact'))}</a>`
    : phone ? `<a class="offer-contact" href="tel:${escapeHtml(phone)}">${escapeHtml(text(language, 'sellerContact'))}</a>` : '';
  const cartAction = offer.isAudivaService || offer.isAudivaDirectory ? '' : signedIn ? `<form class="cart-action" method="post" action="/cart/add">
    <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
    <input type="hidden" name="offerId" value="${escapeHtml(String(offer.id))}">
    <button type="submit">${escapeHtml(text(language, 'addToCart'))}</button>
  </form>` : '';
  const review = admin ? `<div class="offer-review">
    <form method="post" action="/admin/offers/${encodeURIComponent(String(offer.id))}/status">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
      <button name="status" value="approved" type="submit">${escapeHtml(text(language, 'approve'))}</button>
      <button class="secondary" name="status" value="rejected" type="submit">${escapeHtml(text(language, 'reject'))}</button>
    </form>
  </div>` : '';
  return `<article class="offer-card">
    <div class="offer-card-heading"><span class="offer-category">${escapeHtml(categoryLabel(language, offer.category))}</span>${offer.listingType ? `<span class="offer-status">${escapeHtml(offer.listingType)}</span>` : admin ? `<span class="offer-status">${escapeHtml(statusLabel(language, offer.status))}</span>` : ''}</div>
    ${offer.image ? `<img class="offer-image" src="${escapeHtml(offer.image)}" alt="${escapeHtml(offer.imageAlt)}" loading="lazy" decoding="async">` : ''}
    <h2>${escapeHtml(offer.title)}</h2>
    <p>${escapeHtml(offer.description)}</p>
    <p class="offer-location"><span>${escapeHtml(text(language, 'offerLocation'))}</span>${escapeHtml(offer.location)}</p>
    ${price}${contact}${cartAction}${review}
  </article>`;
}

function marketplacePage(req, offers, query) {
  const language = languageFor(req);
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const user = req.marketplaceUser;
  const admin = Boolean(user && req.isAdmin);
  const csrfToken = csrfTokenFor(req);
  const term = query.toLowerCase();
  const serviceOffers = category !== 'Services'
    ? []
    : AUDIVA_SERVICE_OFFERS.filter((offer) => !term || [offer.title, offer.description, offer.category, offer.location]
      .some((value) => String(value).toLowerCase().includes(term)));
  const foodOffers = category !== 'Food'
    ? []
    : AUDIVA_FOOD_OFFERS.filter((offer) => !term || [offer.title, offer.description, offer.category, offer.location, offer.listingType]
      .some((value) => String(value).toLowerCase().includes(term)));
  const artsOffers = category !== 'Arts & crafts'
    ? []
    : AUDIVA_ARTS_OFFERS.filter((offer) => !term || [offer.title, offer.description, offer.category, offer.location, offer.listingType]
      .some((value) => String(value).toLowerCase().includes(term)));
  const homeOffers = category !== 'Home'
    ? []
    : AUDIVA_HOME_OFFERS.filter((offer) => !term || [offer.title, offer.description, offer.category, offer.location, offer.listingType]
      .some((value) => String(value).toLowerCase().includes(term)));
  const marketplaceOffers = [...foodOffers, ...artsOffers, ...homeOffers, ...serviceOffers, ...offers];
  const cards = marketplaceOffers.length
    ? category === 'Food'
      ? [
        ['Restaurant Dining', 'Restaurant dining options in Kigali.', 'Dining'],
        ['Hotel Food & Services', 'Hotel dining, rooms, events, airport transfer, spa, and room service.', 'Hotel Food & Services']
      ].map(([title, description, sectionKey]) => {
        const sectionOffers = marketplaceOffers.filter((offer) => offer.foodSection === sectionKey);
        return sectionOffers.length ? `<section class="directory-section">
          <div class="directory-heading"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div>
          <div class="offer-grid">${sectionOffers.map((offer) => offerCard(offer, language, { signedIn: Boolean(user), csrfToken })).join('')}</div>
        </section>` : '';
      }).join('')
      : category === 'Arts & crafts'
        ? `<section class="directory-section"><div class="directory-heading"><h2>Rwanda Arts & Crafts</h2><p>A curated selection of galleries, craft cooperatives, markets, and creative businesses across Rwanda.</p></div><div class="offer-grid">${marketplaceOffers.map((offer) => offerCard(offer, language, { signedIn: Boolean(user), csrfToken })).join('')}</div></section>`
        : category === 'Home'
          ? [
              ['Real Estate', 'Property agencies and real-estate services across Rwanda.', 'Real Estate'],
              ['Bars & Nightlife', 'Bars and nightlife venues in Rwanda.', 'Bars & Nightlife']
            ].map(([title, description, sectionKey]) => {
              const sectionOffers = marketplaceOffers.filter((offer) => offer.directorySection === sectionKey);
              return sectionOffers.length ? `<section class="directory-section">
                <div class="directory-heading"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div>
                <div class="offer-grid">${sectionOffers.map((offer) => offerCard(offer, language, { signedIn: Boolean(user), csrfToken })).join('')}</div>
              </section>` : '';
            }).join('')
          : `<div class="offer-grid">${marketplaceOffers.map((offer) => offerCard(offer, language, { signedIn: Boolean(user), csrfToken })).join('')}</div>`
    : `<p class="empty-state">${escapeHtml(text(language, 'noOffers'))}</p>`;
  const searchValue = escapeHtml(query);
  return page(text(language, 'marketplaceTitle'), `<div class="site-page">
    ${siteNavigation(language, { signedIn: Boolean(user), admin })}
    <section class="page-intro"><p class="eyebrow">AUDIVA</p><h1>${escapeHtml(text(language, 'marketplaceTitle'))}</h1><p>${escapeHtml(text(language, 'marketplaceIntro'))}</p></section>
    <form class="market-search" method="get" action="/marketplace">
      <label class="sr-only" for="market-query">${escapeHtml(text(language, 'searchPlaceholder'))}</label>
      <input id="market-query" type="search" name="q" value="${searchValue}" placeholder="${escapeHtml(text(language, 'searchPlaceholder'))}" maxlength="80">
      <button type="submit">${escapeHtml(text(language, 'search'))}</button>
    </form>
    <nav class="category-row" aria-label="${escapeHtml(text(language, 'category'))}">
      ${['All Categories', ...OFFER_CATEGORIES].map((item) => {
        const active = item === 'All Categories' ? !category : category === item;
        const href = item === 'All Categories'
          ? `/marketplace${query ? `?q=${encodeURIComponent(query)}` : ''}`
          : `/marketplace?category=${encodeURIComponent(item)}${query ? `&q=${encodeURIComponent(query)}` : ''}`;
        return `<a class="category-chip${active ? ' active' : ''}" href="${escapeHtml(href)}">${escapeHtml(item === 'All Categories' ? text(language, 'allCategories') : categoryLabel(language, item))}</a>`;
      }).join('')}
    </nav>
    <section class="marketplace-results" aria-label="${escapeHtml(text(language, 'marketplaceTitle'))}">${cards}</section>
  </div>`, { bodyClass: 'site-body', language, returnTo: req.originalUrl });
}

function sellerOfferPage(req, error = '') {
  const language = languageFor(req);
  const categories = OFFER_CATEGORIES.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(categoryLabel(language, category))}</option>`).join('');
  const errorBlock = error ? `<p class="form-error" role="alert">${escapeHtml(error)}</p>` : '';
  return page(text(language, 'offerPageTitle'), `<div class="site-page">
    ${siteNavigation(language, { signedIn: true, admin: Boolean(req.isAdmin) })}
    <section class="card form-card">
      <p class="eyebrow">AUDIVA MARKETPLACE</p>
      <h1>${escapeHtml(text(language, 'offerPageTitle'))}</h1>
      <p class="muted">${escapeHtml(text(language, 'offerPageIntro'))}</p>
      ${errorBlock}
      <form method="post" action="/offers">
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfTokenFor(req))}">
        <label for="title">${escapeHtml(text(language, 'offerName'))}</label>
        <input id="title" name="title" maxlength="100" required>
        <label for="description">${escapeHtml(text(language, 'offerDescription'))}</label>
        <textarea id="description" name="description" rows="5" maxlength="2000" required></textarea>
        <label for="category">${escapeHtml(text(language, 'category'))}</label>
        <select id="category" name="category" required><option value="">${escapeHtml(text(language, 'chooseCategory'))}</option>${categories}</select>
        <label for="price">${escapeHtml(text(language, 'price'))}</label>
        <input id="price" name="price" maxlength="80">
        <label for="location">${escapeHtml(text(language, 'location'))}</label>
        <input id="location" name="location" maxlength="120" required>
        <label for="contactPhone">${escapeHtml(text(language, 'phone'))}</label>
        <input id="contactPhone" name="contactPhone" type="tel" maxlength="25" required>
        <button type="submit">${escapeHtml(text(language, 'submitOffer'))}</button>
      </form>
    </section>
  </div>`, { bodyClass: 'site-body', language, returnTo: '/offers/new' });
}

function cartPage(req, items) {
  const language = languageFor(req);
  const csrfToken = csrfTokenFor(req);
  const rows = items.length
    ? `<ul class="account-offers">${items.map((item) => `<li>
      <span><strong>${escapeHtml(item.title)}</strong><br>${escapeHtml(item.price || item.location)}</span>
      <form method="post" action="/cart/remove">
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
        <input type="hidden" name="offerId" value="${escapeHtml(String(item.id))}">
        <button class="secondary" type="submit">${escapeHtml(text(language, 'remove'))}</button>
      </form>
    </li>`).join('')}</ul>`
    : `<p class="muted">${escapeHtml(text(language, 'cartEmpty'))}</p>`;
  const submit = items.length ? `<form method="post" action="/cart/submit">
    <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
    <button type="submit">${escapeHtml(text(language, 'submitOrder'))}</button>
  </form>` : '';
  return page(text(language, 'cartTitle'), `<div class="site-page">
    ${siteNavigation(language, { signedIn: true, admin: Boolean(req.isAdmin) })}
    <section class="card account-card">
      <p class="eyebrow">AUDIVA MARKETPLACE</p>
      <h1>${escapeHtml(text(language, 'cartTitle'))}</h1>
      ${rows}${submit}
    </section>
  </div>`, { bodyClass: 'site-body', language, returnTo: '/cart' });
}

function adminPage(req, pendingOffers, pendingOrders = []) {
  const language = languageFor(req);
  const csrfToken = csrfTokenFor(req);
  const cards = pendingOffers.length
    ? pendingOffers.map((offer) => offerCard(offer, language, { admin: true, csrfToken })).join('')
    : `<p class="empty-state">${escapeHtml(text(language, 'noPending'))}</p>`;
  const orderCards = pendingOrders.length ? pendingOrders.map((order) => {
    let items = [];
    try { items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items; } catch (_error) { items = []; }
    const itemRows = items.map((item) => `<li><span>${escapeHtml(item.title)}</span><strong>${escapeHtml(item.price || item.location)}</strong></li>`).join('');
    return `<article class="offer-card">
      <div class="offer-card-heading"><span class="offer-category">Order #${escapeHtml(String(order.id))}</span></div>
      <ul class="account-offers">${itemRows}</ul>
      <form class="offer-review" method="post" action="/admin/orders/${encodeURIComponent(String(order.id))}/status">
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
        <button name="status" value="confirmed" type="submit">${escapeHtml(text(language, 'confirmOrder'))}</button>
        <button class="secondary" name="status" value="rejected" type="submit">${escapeHtml(text(language, 'rejectOrder'))}</button>
      </form>
    </article>`;
  }).join('') : `<p class="empty-state">${escapeHtml(text(language, 'noPendingOrders'))}</p>`;
  return page(text(language, 'adminTitle'), `<div class="site-page">
    ${siteNavigation(language, { signedIn: true, admin: true })}
    <section class="page-intro"><p class="eyebrow">AUDIVA / ADMIN</p><h1>${escapeHtml(text(language, 'adminTitle'))}</h1><p>${escapeHtml(text(language, 'adminIntro'))}</p></section>
    <h2 class="section-title">${escapeHtml(text(language, 'pendingOffers'))} <span>${pendingOffers.length}</span></h2>
    <section class="offer-grid">${cards}</section>
    <h2 class="section-title">${escapeHtml(text(language, 'pendingOrders'))} <span>${pendingOrders.length}</span></h2>
    <section class="offer-grid">${orderCards}</section>
  </div>`, { bodyClass: 'site-body', language, returnTo: '/admin' });
}

function csrfTokenFor(req) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = randomBytes(32).toString('hex');
  }
  return req.session.csrfToken;
}

function csrfIsValid(req) {
  const expected = req.session.csrfToken;
  const provided = req.body && req.body._csrf;
  if (typeof expected !== 'string' || typeof provided !== 'string') {
    return false;
  }
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  return expectedBuffer.length === providedBuffer.length && timingSafeEqual(expectedBuffer, providedBuffer);
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => error ? reject(error) : resolve());
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => error ? reject(error) : resolve());
  });
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function createApp({ pool, sessionSecret, production = process.env.NODE_ENV === 'production', adminEmails = process.env.ADMIN_EMAILS, corsOrigins = process.env.CORS_ORIGINS }) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('A PostgreSQL pool is required.');
  }
  if (typeof sessionSecret !== 'string' || Buffer.byteLength(sessionSecret) < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 bytes.');
  }

  const app = express();
  const dummyPasswordHash = hashPassword(randomBytes(32).toString('base64url'));
  const authorizedAdmins = new Set(String(adminEmails || '').split(',').map(normalizeEmail).filter(Boolean));
  const allowedOrigins = new Set(String(corsOrigins || '').split(',').map((origin) => origin.trim()).filter(Boolean));
  if (!production) {
    allowedOrigins.add('http://localhost:5173');
    allowedOrigins.add('http://127.0.0.1:5173');
  }
  const sessionStore = new PgSessionStore({
    pool,
    tableName: 'user_sessions',
    createTableIfMissing: true
  });

  app.disable('x-powered-by');
  if (production) {
    app.set('trust proxy', 1);
  }
  app.use(helmet());
  app.use('/api', (req, res, next) => {
    const origin = req.get('Origin');
    if (origin && !allowedOrigins.has(origin)) {
      return res.status(403).json({ error: 'Origin not allowed.' });
    }
    if (origin) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Access-Control-Allow-Credentials', 'true');
      res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      res.vary('Origin');
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.use(session({
    name: 'audiva.sid',
    store: sessionStore,
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: production,
      sameSite: 'lax',
      maxAge: SESSION_MAX_AGE
    }
  }));
  app.use(express.static(path.join(__dirname, '..', 'public'), { index: false, maxAge: production ? '1h' : 0 }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many attempts. Please wait a little while and try again.'
  });
  const offerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many offers submitted. Please try again later.'
  });

  async function attachUser(req) {
    const user = await currentUser(pool, req);
    req.marketplaceUser = user;
    req.isAdmin = Boolean(user && authorizedAdmins.has(normalizeEmail(user.email)));
    return user;
  }

  async function requireApiUser(req, res) {
    const user = await attachUser(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in to continue.' });
      return null;
    }
    return user;
  }

  app.get('/healthz', asyncRoute(async (_req, res) => {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ok' });
  }));

  app.get('/api/session', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    res.json({
      user: user ? {
        id: String(user.id),
        email: user.email,
        isAdmin: req.isAdmin
      } : null,
      csrfToken: csrfTokenFor(req)
    });
  }));

  app.get('/api/offers', asyncRoute(async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const result = await pool.query(`
      SELECT id, title, description, category, price, location, contact_phone
      FROM seller_offers
      WHERE status = 'approved'
        AND ($1 = '' OR title ILIKE $2 OR description ILIKE $2 OR category ILIKE $2 OR location ILIKE $2)
      ORDER BY created_at DESC
      LIMIT 60
    `, [query, `%${query}%`]);
    res.json({ offers: result.rows });
  }));

  app.post('/api/offers', offerLimiter, asyncRoute(async (req, res) => {
    const user = await requireApiUser(req, res);
    if (!user) return;
    if (!csrfIsValid(req)) {
      return res.status(403).json({ error: 'Request expired. Refresh the page and try again.' });
    }
    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const category = typeof body.category === 'string' ? body.category : '';
    const price = typeof body.price === 'string' ? body.price.trim() : '';
    const location = typeof body.location === 'string' ? body.location.trim() : '';
    const contactPhone = typeof body.contactPhone === 'string' ? body.contactPhone.trim() : '';
    const phoneDigits = contactPhone.replace(/\D/g, '');
    const valid = title.length >= 3 && title.length <= 100
      && description.length >= 20 && description.length <= 2000
      && OFFER_CATEGORIES.includes(category)
      && price.length <= 80
      && location.length >= 2 && location.length <= 120
      && contactPhone.length <= 25 && phoneDigits.length >= 7 && /^[+\d][\d ().-]{5,24}$/.test(contactPhone);
    if (!valid) {
      return res.status(400).json({ error: 'Check the title, description, category, location, and phone number.' });
    }
    const result = await pool.query(`
      INSERT INTO seller_offers (seller_id, title, description, category, price, location, contact_phone)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, title, status
    `, [user.id, title, description, category, price, location, contactPhone]);
    res.status(201).json({ offer: result.rows[0] });
  }));

  app.post('/api/auth/register', authLimiter, asyncRoute(async (req, res) => {
    const body = req.body || {};
    const email = normalizeEmail(body.email);
    const password = body.password;
    if (!isValidEmail(email) || typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password, 'utf8') > 1024) {
      return res.status(400).json({ error: 'Enter a valid email address and a password of at least 12 characters.' });
    }
    if (!csrfIsValid(req)) {
      return res.status(403).json({ error: 'Request expired. Refresh the page and try again.' });
    }

    const passwordHash = await hashPassword(password);
    let result;
    try {
      result = await pool.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
        [email, passwordHash]
      );
    } catch (error) {
      if (error.code === '23505') {
        return res.status(400).json({ error: 'That account could not be created. Try signing in instead.' });
      }
      throw error;
    }

    await regenerateSession(req);
    req.session.userId = result.rows[0].id;
    req.session.csrfToken = randomBytes(32).toString('hex');
    await saveSession(req);
    const user = result.rows[0];
    res.status(201).json({
      user: { id: String(user.id), email: user.email, isAdmin: authorizedAdmins.has(normalizeEmail(user.email)) },
      csrfToken: req.session.csrfToken
    });
  }));

  app.post('/api/auth/login', authLimiter, asyncRoute(async (req, res) => {
    const body = req.body || {};
    const email = normalizeEmail(body.email);
    const password = body.password;
    if (!isValidEmail(email) || typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 1024) {
      return res.status(400).json({ error: 'Email or password is incorrect.' });
    }
    if (!csrfIsValid(req)) {
      return res.status(403).json({ error: 'Request expired. Refresh the page and try again.' });
    }

    const result = await pool.query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    const passwordHash = user ? user.password_hash : await dummyPasswordHash;
    const passwordMatches = await verifyPassword(password, passwordHash);
    if (!user || !passwordMatches) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.csrfToken = randomBytes(32).toString('hex');
    await saveSession(req);
    res.json({
      user: { id: String(user.id), email: user.email, isAdmin: authorizedAdmins.has(normalizeEmail(user.email)) },
      csrfToken: req.session.csrfToken
    });
  }));

  app.post('/api/auth/logout', asyncRoute(async (req, res) => {
    if (!csrfIsValid(req)) {
      return res.status(403).json({ error: 'Request expired. Refresh the page and try again.' });
    }
    await new Promise((resolve, reject) => {
      req.session.destroy((error) => error ? reject(error) : resolve());
    });
    res.clearCookie('audiva.sid', {
      httpOnly: true,
      secure: production,
      sameSite: 'lax'
    });
    res.json({ ok: true });
  }));

  app.get('/api/orders', asyncRoute(async (req, res) => {
    const user = await requireApiUser(req, res);
    if (!user) return;
    const result = await pool.query(
      'SELECT id, items, status, created_at FROM client_orders WHERE client_id = $1 ORDER BY created_at DESC LIMIT 50',
      [user.id]
    );
    res.json({ orders: result.rows });
  }));

  app.post('/api/orders', offerLimiter, asyncRoute(async (req, res) => {
    const user = await requireApiUser(req, res);
    if (!user) return;
    if (!csrfIsValid(req)) {
      return res.status(403).json({ error: 'Request expired. Refresh the page and try again.' });
    }
    const offerIds = Array.isArray(req.body && req.body.offerIds) ? [...new Set(req.body.offerIds)] : [];
    if (!offerIds.length || offerIds.length > 20 || offerIds.some((id) => typeof id !== 'string' || !/^\d{1,18}$/.test(id))) {
      return res.status(400).json({ error: 'Select between 1 and 20 valid offers.' });
    }

    const offers = await pool.query(`
      SELECT id, title, description, price, location, contact_phone
      FROM seller_offers
      WHERE status = 'approved' AND id = ANY($1::bigint[])
      ORDER BY created_at DESC
    `, [offerIds]);
    if (offers.rows.length !== offerIds.length) {
      return res.status(400).json({ error: 'One or more offers are no longer available. Refresh and try again.' });
    }
    const items = offers.rows.map((offer) => ({
      offerId: String(offer.id),
      title: offer.title,
      description: offer.description,
      price: offer.price,
      location: offer.location,
      contactPhone: offer.contact_phone
    }));
    const result = await pool.query(
      'INSERT INTO client_orders (client_id, items) VALUES ($1, $2::jsonb) RETURNING id, items, status, created_at',
      [user.id, JSON.stringify(items)]
    );
    res.status(201).json({ order: result.rows[0] });
  }));

  app.get('/api/admin/orders', asyncRoute(async (req, res) => {
    const user = await requireApiUser(req, res);
    if (!user) return;
    if (!req.isAdmin) return res.status(403).json({ error: 'Administrator access is required.' });
    const result = await pool.query(`
      SELECT orders.id, orders.client_id, users.email AS client_email, orders.items, orders.status, orders.created_at
      FROM client_orders AS orders
      JOIN users ON users.id = orders.client_id
      WHERE orders.status = 'pending'
      ORDER BY orders.created_at ASC
      LIMIT 100
    `);
    res.json({ orders: result.rows });
  }));

  app.get('/api/admin/offers', asyncRoute(async (req, res) => {
    const user = await requireApiUser(req, res);
    if (!user) return;
    if (!req.isAdmin) return res.status(403).json({ error: 'Administrator access is required.' });
    const result = await pool.query(`
      SELECT offers.id, offers.title, offers.description, offers.category, offers.price,
        offers.location, offers.contact_phone, offers.status, users.email AS seller_email
      FROM seller_offers AS offers
      JOIN users ON users.id = offers.seller_id
      WHERE offers.status = 'pending'
      ORDER BY offers.created_at ASC
      LIMIT 100
    `);
    res.json({ offers: result.rows });
  }));

  app.post('/api/admin/offers/:id/status', asyncRoute(async (req, res) => {
    const user = await requireApiUser(req, res);
    if (!user) return;
    if (!req.isAdmin) return res.status(403).json({ error: 'Administrator access is required.' });
    if (!csrfIsValid(req)) {
      return res.status(403).json({ error: 'Request expired. Refresh the page and try again.' });
    }
    const offerId = /^\d{1,18}$/.test(req.params.id) ? req.params.id : '';
    const status = req.body && req.body.status;
    if (!offerId || !['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid offer review.' });
    }
    const result = await pool.query(`
      UPDATE seller_offers
      SET status = $2, reviewed_at = NOW()
      WHERE id = $1 AND status = 'pending'
      RETURNING id, status
    `, [offerId, status]);
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Offer was not found or has already been reviewed.' });
    }
    res.json({ offer: result.rows[0] });
  }));

  app.post('/api/admin/orders/:id/status', asyncRoute(async (req, res) => {
    const user = await requireApiUser(req, res);
    if (!user) return;
    if (!req.isAdmin) return res.status(403).json({ error: 'Administrator access is required.' });
    if (!csrfIsValid(req)) {
      return res.status(403).json({ error: 'Request expired. Refresh the page and try again.' });
    }
    const orderId = /^\d{1,18}$/.test(req.params.id) ? req.params.id : '';
    const status = req.body && req.body.status;
    if (!orderId || !['confirmed', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid order review.' });
    }
    const result = await pool.query(`
      UPDATE client_orders
      SET status = $2, reviewed_at = NOW()
      WHERE id = $1 AND status = 'pending'
      RETURNING id, status
    `, [orderId, status]);
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Order was not found or has already been reviewed.' });
    }
    res.json({ order: result.rows[0] });
  }));

  app.get('/language/:language', asyncRoute(async (req, res) => {
    if (!LANGUAGES.includes(req.params.language)) {
      return res.status(400).send('Unsupported language.');
    }
    res.cookie('audiva.lang', req.params.language, {
      httpOnly: true,
      sameSite: 'lax',
      secure: production,
      maxAge: 365 * 24 * 60 * 60 * 1000,
      path: '/'
    });
    res.redirect(303, safeReturnTo(req.query.returnTo));
  }));

  app.get('/', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    res.send(landingPage(languageFor(req), { signedIn: Boolean(user), admin: req.isAdmin }));
  }));

  app.get('/marketplace', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const category = typeof req.query.category === 'string' && OFFER_CATEGORIES.includes(req.query.category)
      ? req.query.category
      : '';
    const searchTerm = `%${query}%`;
    const categoryClause = category ? `\n        AND category = $3` : '';
    const sql = `
      SELECT id, title, description, category, price, location, contact_phone, status
      FROM seller_offers
      WHERE status = 'approved'
        AND ($1 = '' OR title ILIKE $2 OR description ILIKE $2 OR category ILIKE $2 OR location ILIKE $2)
        ${categoryClause}
      ORDER BY created_at DESC
      LIMIT 60
    `;
    const params = category ? [query, searchTerm, category] : [query, searchTerm];
    const result = await pool.query(sql, params);
    req.marketplaceUser = user;
    res.send(marketplacePage(req, result.rows, query));
  }));

  app.post('/cart/add', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    if (!user) return res.redirect(303, '/login');
    if (!csrfIsValid(req)) return res.status(403).send('Request expired.');
    const offerId = /^\d{1,18}$/.test(req.body.offerId) ? req.body.offerId : '';
    if (!offerId) return res.status(400).send('Invalid offer.');
    const result = await pool.query(
      "SELECT id FROM seller_offers WHERE id = $1 AND status = 'approved'",
      [offerId]
    );
    if (!result.rows[0]) return res.status(404).send('Offer was not found or is not approved.');
    const cart = Array.isArray(req.session.cart) ? req.session.cart : [];
    if (!cart.includes(offerId)) cart.push(offerId);
    req.session.cart = cart;
    await saveSession(req);
    res.redirect(303, '/cart');
  }));

  app.get('/cart', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    if (!user) return res.redirect(303, '/login');
    const cart = Array.isArray(req.session.cart) ? req.session.cart : [];
    if (!cart.length) return res.send(cartPage(req, []));
    const result = await pool.query(
      "SELECT id, title, price, location FROM seller_offers WHERE status = 'approved' AND id = ANY($1::bigint[])",
      [cart.map((id) => Number(id))]
    );
    res.send(cartPage(req, result.rows));
  }));

  app.post('/cart/remove', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    if (!user) return res.redirect(303, '/login');
    if (!csrfIsValid(req)) return res.status(403).send('Request expired.');
    const offerId = typeof req.body.offerId === 'string' ? req.body.offerId : '';
    req.session.cart = (Array.isArray(req.session.cart) ? req.session.cart : []).filter((id) => id !== offerId);
    await saveSession(req);
    res.redirect(303, '/cart');
  }));

  app.post('/cart/submit', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    if (!user) return res.redirect(303, '/login');
    if (!csrfIsValid(req)) return res.status(403).send('Request expired.');
    const cart = Array.isArray(req.session.cart) ? req.session.cart : [];
    if (!cart.length) return res.redirect(303, '/cart');
    const result = await pool.query(
      "SELECT id, title, description, price, location, contact_phone FROM seller_offers WHERE status = 'approved' AND id = ANY($1::bigint[])",
      [cart.map((id) => Number(id))]
    );
    if (!result.rows.length) return res.redirect(303, '/cart');
    const items = result.rows.map((item) => ({
      offerId: item.id,
      title: item.title,
      description: item.description,
      price: item.price,
      location: item.location,
      contactPhone: item.contact_phone
    }));
    await pool.query(
      'INSERT INTO client_orders (client_id, items) VALUES ($1, $2::jsonb)',
      [user.id, JSON.stringify(items)]
    );
    req.session.cart = [];
    await saveSession(req);
    res.redirect(303, '/account?order=submitted');
  }));

  app.get('/offers/new', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    if (!user) {
      return res.redirect(303, '/login');
    }
    res.send(sellerOfferPage(req));
  }));

  app.post('/offers', offerLimiter, asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    if (!user) {
      return res.redirect(303, '/login');
    }
    if (!csrfIsValid(req)) {
      return res.status(403).send(page('Request expired', '<section class="card"><h1>Request expired</h1><p class="muted">Refresh the page and try again.</p><a class="button-link" href="/offers/new">Return to the offer form</a></section>', { language: languageFor(req), returnTo: '/offers/new' }));
    }

    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const category = typeof req.body.category === 'string' ? req.body.category : '';
    const price = typeof req.body.price === 'string' ? req.body.price.trim() : '';
    const location = typeof req.body.location === 'string' ? req.body.location.trim() : '';
    const contactPhone = typeof req.body.contactPhone === 'string' ? req.body.contactPhone.trim() : '';
    const phoneDigits = contactPhone.replace(/\D/g, '');
    const valid = title.length >= 3 && title.length <= 100
      && description.length >= 20 && description.length <= 2000
      && OFFER_CATEGORIES.includes(category)
      && price.length <= 80
      && location.length >= 2 && location.length <= 120
      && contactPhone.length <= 25 && phoneDigits.length >= 7 && /^[+\d][\d ().-]{5,24}$/.test(contactPhone);
    if (!valid) {
      const language = languageFor(req);
      return res.status(400).send(sellerOfferPage(req, text(language, 'invalidOffer')));
    }

    await pool.query(`
      INSERT INTO seller_offers (seller_id, title, description, category, price, location, contact_phone)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [user.id, title, description, category, price, location, contactPhone]);
    res.redirect(303, '/account?offer=submitted');
  }));

  app.get('/admin', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    if (!user) {
      return res.redirect(303, '/login');
    }
    if (!req.isAdmin) {
      return res.status(403).send(page('Forbidden', `<section class="card"><h1>${escapeHtml(text(languageFor(req), 'notAuthorized'))}</h1></section>`, { language: languageFor(req), returnTo: '/admin' }));
    }
    const result = await pool.query(`
      SELECT id, title, description, category, price, location, contact_phone, status
      FROM seller_offers
      WHERE status = 'pending'
      ORDER BY created_at ASC
      LIMIT 100
    `);
    const orders = await pool.query(`
      SELECT id, items, status
      FROM client_orders
      WHERE status = 'pending'
      ORDER BY created_at ASC
      LIMIT 100
    `);
    res.send(adminPage(req, result.rows, orders.rows));
  }));

  app.post('/admin/offers/:id/status', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    if (!user) {
      return res.redirect(303, '/login');
    }
    if (!req.isAdmin) {
      return res.status(403).send('Forbidden.');
    }
    if (!csrfIsValid(req)) {
      return res.status(403).send(page('Request expired', '<section class="card"><h1>Request expired</h1><p class="muted">Refresh the page and try again.</p><a class="button-link" href="/admin">Return to admin</a></section>', { language: languageFor(req), returnTo: '/admin' }));
    }
    const offerId = /^\d{1,18}$/.test(req.params.id) ? req.params.id : '';
    const status = req.body.status;
    if (!offerId || !['approved', 'rejected'].includes(status)) {
      return res.status(400).send('Invalid offer review.');
    }
    const result = await pool.query(`
      UPDATE seller_offers
      SET status = $2, reviewed_at = NOW()
      WHERE id = $1 AND status = 'pending'
      RETURNING id
    `, [offerId, status]);
    if (!result.rows[0]) {
      return res.status(404).send('Offer was not found or has already been reviewed.');
    }
    res.redirect(303, '/admin');
  }));

  app.post('/admin/orders/:id/status', asyncRoute(async (req, res) => {
    const user = await attachUser(req);
    if (!user) return res.redirect(303, '/login');
    if (!req.isAdmin) return res.status(403).send('Forbidden.');
    if (!csrfIsValid(req)) return res.status(403).send('Request expired.');
    const orderId = /^\d{1,18}$/.test(req.params.id) ? req.params.id : '';
    const status = req.body.status;
    if (!orderId || !['confirmed', 'rejected'].includes(status)) {
      return res.status(400).send('Invalid order review.');
    }
    const result = await pool.query(`
      UPDATE client_orders
      SET status = $2, reviewed_at = NOW()
      WHERE id = $1 AND status = 'pending'
      RETURNING id
    `, [orderId, status]);
    if (!result.rows[0]) return res.status(404).send('Order was not found or has already been reviewed.');
    res.redirect(303, '/admin');
  }));

  app.get('/register', (req, res) => {
    if (req.session.userId) {
      return res.redirect('/account');
    }
    res.send(authenticationPage(req, 'register'));
  });

  app.post('/register', authLimiter, asyncRoute(async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;
    if (!isValidEmail(email) || typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password, 'utf8') > 1024) {
      return res.status(400).send(authenticationPage(req, 'register', { email, errorKey: 'badRegistration' }));
    }
    if (!csrfIsValid(req)) {
      return res.status(403).send(page('Request expired', '<section class="card"><h1>Request expired</h1><p class="muted">Refresh the page and try again.</p><a class="button-link" href="/register">Return to sign up</a></section>'));
    }

    const passwordHash = await hashPassword(password);
    let result;
    try {
      result = await pool.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
        [email, passwordHash]
      );
    } catch (error) {
      if (error.code === '23505') {
        return res.status(400).send(authenticationPage(req, 'register', { email, errorKey: 'duplicateAccount' }));
      }
      throw error;
    }

    await regenerateSession(req);
    req.session.userId = result.rows[0].id;
    req.session.csrfToken = randomBytes(32).toString('hex');
    await saveSession(req);
    res.redirect(303, '/account');
  }));

  app.get('/login', (req, res) => {
    if (req.session.userId) {
      return res.redirect('/account');
    }
    res.send(authenticationPage(req, 'login'));
  });

  app.post('/login', authLimiter, asyncRoute(async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;
    if (!isValidEmail(email) || typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 1024) {
      return res.status(400).send(authenticationPage(req, 'login', { email, errorKey: 'badCredentials' }));
    }
    if (!csrfIsValid(req)) {
      return res.status(403).send(page('Request expired', '<section class="card"><h1>Request expired</h1><p class="muted">Refresh the page and try again.</p><a class="button-link" href="/login">Return to sign in</a></section>'));
    }

    const result = await pool.query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    const passwordHash = user ? user.password_hash : await dummyPasswordHash;
    const passwordMatches = await verifyPassword(password, passwordHash);
    if (!user || !passwordMatches) {
      return res.status(401).send(authenticationPage(req, 'login', { email, errorKey: 'badCredentials' }));
    }

    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.csrfToken = randomBytes(32).toString('hex');
    await saveSession(req);
    res.redirect(303, '/account');
  }));

  app.get('/account', asyncRoute(async (req, res) => {
    if (!req.session.userId) {
      return res.redirect('/login');
    }
    const user = await currentUser(pool, req);
    if (!user) {
      req.session.destroy((error) => {
        if (error) {
          return res.status(500).send(page('Error', '<section class="card"><h1>Something went wrong</h1><p class="muted">Please try again.</p></section>'));
        }
        res.clearCookie('audiva.sid');
        res.redirect(303, '/login');
      });
      return;
    }
    const offers = await pool.query(
      'SELECT title, status FROM seller_offers WHERE seller_id = $1 ORDER BY created_at DESC LIMIT 50',
      [user.id]
    );
    const orders = await pool.query(
      'SELECT id, items, status FROM client_orders WHERE client_id = $1 ORDER BY created_at DESC LIMIT 50',
      [user.id]
    );
    const language = languageFor(req);
    req.marketplaceUser = user;
    req.isAdmin = authorizedAdmins.has(normalizeEmail(user.email));
    const offerRows = offers.rows.length
      ? `<ul class="account-offers">${offers.rows.map((offer) => `<li><span>${escapeHtml(offer.title)}</span><strong class="status-${escapeHtml(offer.status)}">${escapeHtml(statusLabel(language, offer.status))}</strong></li>`).join('')}</ul>`
      : `<p class="muted">${escapeHtml(text(language, 'noAccountOffers'))}</p>`;
    const submitted = req.query.offer === 'submitted' ? `<p class="success-note" role="status">${escapeHtml(text(language, 'offerSaved'))}</p>` : '';
    const orderSubmitted = req.query.order === 'submitted' ? `<p class="success-note" role="status">${escapeHtml(text(language, 'orderSubmitted'))}</p>` : '';
    const orderRows = orders.rows.length
      ? `<ul class="account-offers">${orders.rows.map((order) => {
          let items = [];
          try { items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items; } catch (_error) { items = []; }
          const titles = items.map((item) => item.title).join(', ');
          const status = order.status === 'confirmed' ? text(language, 'orderConfirmed') : order.status === 'rejected' ? text(language, 'orderRejected') : text(language, 'statusPending');
          return `<li><span>Order #${escapeHtml(String(order.id))}: ${escapeHtml(titles)}</span><strong class="status-${escapeHtml(order.status)}">${escapeHtml(status)}</strong></li>`;
        }).join('')}</ul>`
      : `<p class="muted">${escapeHtml(text(language, 'noOrders'))}</p>`;
    res.send(page(text(language, 'accountTitle'), `<div class="site-page">
      ${siteNavigation(language, { signedIn: true, admin: req.isAdmin })}
      <section class="card account-card">
        <p class="eyebrow">${escapeHtml(text(language, 'portal'))}</p>
        <h1>${escapeHtml(text(language, 'accountTitle'))}</h1>
        <p class="muted">${escapeHtml(text(language, 'accountSignedIn'))} <strong>${escapeHtml(user.email)}</strong></p>
        ${submitted}
        ${orderSubmitted}
        <a class="landing-button" href="/offers/new">${escapeHtml(text(language, 'postOffer'))}</a>
        <a class="landing-button" href="/cart">${escapeHtml(text(language, 'cart'))}</a>
        <h2 class="section-title">${escapeHtml(text(language, 'accountOffers'))}</h2>
        ${offerRows}
        <h2 class="section-title">${escapeHtml(text(language, 'orders'))}</h2>
        ${orderRows}
        <form method="post" action="/logout">
          <input type="hidden" name="_csrf" value="${escapeHtml(csrfTokenFor(req))}">
          <button class="secondary" type="submit">${escapeHtml(text(language, 'signOut'))}</button>
        </form>
      </section>
    </div>`, { bodyClass: 'site-body', language, returnTo: '/account' }));
  }));

  app.post('/logout', asyncRoute(async (req, res) => {
    if (!csrfIsValid(req)) {
      return res.status(403).send(page('Request expired', '<section class="card"><h1>Request expired</h1><p class="muted">Refresh the page and try again.</p><a class="button-link" href="/account">Return to your account</a></section>'));
    }
    await new Promise((resolve, reject) => {
      req.session.destroy((error) => error ? reject(error) : resolve());
    });
    res.clearCookie('audiva.sid', { httpOnly: true, secure: production, sameSite: 'lax' });
    res.redirect(303, '/login');
  }));

  app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API route not found.' });
    }
    res.status(404).send(page('Not found', '<section class="card"><h1>Page not found</h1><p class="muted">The page you requested does not exist.</p><a class="button-link" href="/">Go to AUDIVA</a></section>'));
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }
    console.error('Request failed', { message: error.message, code: error.code });
    if (req.path.startsWith('/api/')) {
      return res.status(500).json({ error: 'The request could not be completed. Please try again.' });
    }
    res.status(500).send(page('Error', '<section class="card"><h1>Something went wrong</h1><p class="muted">Please try again shortly.</p></section>'));
  });

  return app;
}

module.exports = { createApp };
