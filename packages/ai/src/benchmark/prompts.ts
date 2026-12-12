import type { BenchPrompt } from './types';

/**
 * Benchmark prompts, written the way customers type them: short, informal, no design words.
 * Ids are permanent (runs are keyed by them); add new prompts at the end of a category with a
 * new number rather than editing one, so old scores stay comparable.
 */
export const BENCH_PROMPTS: BenchPrompt[] = [
    // Landing pages: one page, one goal
    { id: 'landing-01', category: 'landing', kind: 'website', prompt: 'A landing page for my new budgeting app for students. I want people to join the waitlist.', mustHave: ['hero', 'features', 'waitlist form', 'faq'] },
    { id: 'landing-02', category: 'landing', kind: 'website', prompt: 'page for my ebook about sourdough baking, people should be able to buy it for $12', mustHave: ['hero', 'what you learn', 'author', 'buy button', 'testimonials'] },
    { id: 'landing-03', category: 'landing', kind: 'website', prompt: "We're running a 5k charity run in Leeds on 14 June. Need a page with details and sign up.", mustHave: ['date and place', 'route', 'sign-up form', 'charity info', 'faq'] },
    { id: 'landing-04', category: 'landing', kind: 'website', prompt: 'One page for my podcast about African tech startups with the latest episodes and where to listen', mustHave: ['hero', 'episodes', 'listen links', 'host', 'newsletter'] },
    { id: 'landing-05', category: 'landing', kind: 'website', prompt: 'Launch page for a reusable water bottle that tracks how much you drink. Preorders open next month.', mustHave: ['hero', 'product features', 'preorder form', 'specs', 'faq'] },
    { id: 'landing-06', category: 'landing', kind: 'website', prompt: 'I teach an online course on Excel for small business owners, make a page to sell it', mustHave: ['hero', 'curriculum', 'instructor', 'pricing', 'testimonials', 'faq'] },
    { id: 'landing-07', category: 'landing', kind: 'website', prompt: 'wedding website for Amina and Joel, 22 August, Nairobi. RSVP and schedule please', mustHave: ['couple', 'date and venue', 'schedule', 'rsvp form', 'travel info'] },
    { id: 'landing-08', category: 'landing', kind: 'website', prompt: 'A page for a free webinar on getting your first 100 customers, Thursday 6pm', mustHave: ['hero', 'date and time', 'speaker', 'what you learn', 'registration form'] },
    { id: 'landing-09', category: 'landing', kind: 'website', prompt: 'Coming soon page for my clothing brand Kito. Dark and minimal. Collect emails.', mustHave: ['brand', 'email sign-up', 'social links'] },
    { id: 'landing-10', category: 'landing', kind: 'website', prompt: 'Mobile app download page for a meditation app called Still. Link to both app stores.', mustHave: ['hero', 'app store links', 'features', 'screenshots', 'reviews'] },
    { id: 'landing-11', category: 'landing', kind: 'website', prompt: 'Fundraising page for our school library, we need £5000 for new books', mustHave: ['story', 'progress toward goal', 'donate button', 'how money is used'] },
    { id: 'landing-12', category: 'landing', kind: 'website', prompt: 'Página para mi taller de cerámica de fin de semana en Valencia, con reservas', mustHave: ['hero', 'what you make', 'dates', 'price', 'booking form'] },

    // Local businesses: several pages, contact and opening hours
    { id: 'local-01', category: 'localBusiness', kind: 'website', prompt: 'Website for my Italian restaurant Nonna Rosa. Menu, opening hours, booking a table.', mustHave: ['home', 'menu', 'opening hours', 'booking', 'contact'] },
    { id: 'local-02', category: 'localBusiness', kind: 'website', prompt: 'hair salon in Manchester, show prices and let people book', mustHave: ['home', 'services and prices', 'booking', 'team', 'contact'] },
    { id: 'local-03', category: 'localBusiness', kind: 'website', prompt: "I'm a plumber covering south London. 24/7 emergency callouts. Need people to call me or get a quote.", mustHave: ['home', 'services', 'areas covered', 'quote form', 'phone number'] },
    { id: 'local-04', category: 'localBusiness', kind: 'website', prompt: 'Dental clinic website, family friendly, we take new patients', mustHave: ['home', 'treatments', 'team', 'new patients', 'contact'] },
    { id: 'local-05', category: 'localBusiness', kind: 'website', prompt: 'Coffee shop with a small bakery. Cosy vibe. Show the menu and where we are.', mustHave: ['home', 'menu', 'about', 'location map', 'opening hours'] },
    { id: 'local-06', category: 'localBusiness', kind: 'website', prompt: 'Yoga studio with a class timetable and intro offer for new students', mustHave: ['home', 'timetable', 'teachers', 'pricing', 'intro offer'] },
    { id: 'local-07', category: 'localBusiness', kind: 'website', prompt: 'Law firm specialising in immigration. Serious and trustworthy.', mustHave: ['home', 'practice areas', 'team', 'consultation form', 'contact'] },
    { id: 'local-08', category: 'localBusiness', kind: 'website', prompt: 'dog grooming and daycare, playful, prices and booking', mustHave: ['home', 'services and prices', 'gallery', 'booking', 'contact'] },
    { id: 'local-09', category: 'localBusiness', kind: 'website', prompt: 'Driving school with lesson packages and instructor profiles', mustHave: ['home', 'packages', 'instructors', 'booking', 'faq'] },
    { id: 'local-10', category: 'localBusiness', kind: 'website', prompt: 'Boutique hotel by the sea in Cornwall, 12 rooms, want direct bookings', mustHave: ['home', 'rooms', 'gallery', 'booking enquiry', 'location'] },

    // SaaS marketing sites
    { id: 'saas-01', category: 'saasMarketing', kind: 'website', prompt: 'Marketing site for an invoicing tool for freelancers. Features, pricing with 3 plans, sign up.', mustHave: ['home', 'features', 'pricing', 'sign-up', 'faq'] },
    { id: 'saas-02', category: 'saasMarketing', kind: 'website', prompt: 'Site for our AI meeting notes product. Integrations with Zoom and Google Meet. Book a demo.', mustHave: ['home', 'how it works', 'integrations', 'pricing', 'demo form'] },
    { id: 'saas-03', category: 'saasMarketing', kind: 'website', prompt: 'HR software for small companies: payroll, leave, onboarding. Need a site that looks enterprise ready.', mustHave: ['home', 'features', 'security', 'pricing', 'customers', 'contact sales'] },
    { id: 'saas-04', category: 'saasMarketing', kind: 'website', prompt: 'Developer tool for monitoring APIs. Technical audience, show code snippets.', mustHave: ['home', 'features', 'code example', 'docs link', 'pricing'] },
    { id: 'saas-05', category: 'saasMarketing', kind: 'website', prompt: 'restaurant table booking software, sell to restaurant owners', mustHave: ['home', 'features', 'pricing', 'testimonials', 'free trial'] },
    { id: 'saas-06', category: 'saasMarketing', kind: 'website', prompt: 'Site for a password manager for families', mustHave: ['home', 'features', 'security', 'pricing', 'download'] },
    { id: 'saas-07', category: 'saasMarketing', kind: 'website', prompt: 'Website for a school management system used by headteachers in Kenya', mustHave: ['home', 'features', 'pricing', 'case study', 'contact'] },
    { id: 'saas-08', category: 'saasMarketing', kind: 'website', prompt: 'Changelog and pricing site for our email marketing tool, with a comparison against Mailchimp', mustHave: ['home', 'pricing', 'comparison table', 'changelog'] },

    // Portfolios and personal sites
    { id: 'portfolio-01', category: 'portfolio', kind: 'website', prompt: "I'm a wedding photographer. Show off my work and let couples enquire.", mustHave: ['home', 'gallery', 'packages', 'about', 'enquiry form'] },
    { id: 'portfolio-02', category: 'portfolio', kind: 'website', prompt: 'Portfolio for a product designer with 4 case studies', mustHave: ['home', 'case studies', 'case study detail', 'about', 'contact'] },
    { id: 'portfolio-03', category: 'portfolio', kind: 'website', prompt: 'personal site for a freelance copywriter, minimal', mustHave: ['home', 'services', 'samples', 'testimonials', 'contact'] },
    { id: 'portfolio-04', category: 'portfolio', kind: 'website', prompt: 'Architecture studio portfolio, big images, very clean', mustHave: ['home', 'projects', 'project detail', 'studio', 'contact'] },
    { id: 'portfolio-05', category: 'portfolio', kind: 'website', prompt: 'Musician website with tour dates, music and merch', mustHave: ['home', 'tour dates', 'music', 'merch', 'newsletter'] },

    // Online shops
    { id: 'shop-01', category: 'ecommerce', kind: 'website', prompt: 'Online shop for handmade candles, about 15 products', mustHave: ['home', 'product list', 'product page', 'cart', 'about'] },
    { id: 'shop-02', category: 'ecommerce', kind: 'website', prompt: 'store for my sneaker resale business with filters by size and brand', mustHave: ['home', 'product list with filters', 'product page', 'cart'] },
    { id: 'shop-03', category: 'ecommerce', kind: 'website', prompt: 'Skincare brand shop, natural ingredients, premium feel', mustHave: ['home', 'products', 'ingredients', 'product page', 'reviews'] },
    { id: 'shop-04', category: 'ecommerce', kind: 'website', prompt: 'Farm shop selling veg boxes on weekly subscription', mustHave: ['home', 'boxes', 'how it works', 'delivery areas', 'subscribe'] },
    { id: 'shop-05', category: 'ecommerce', kind: 'website', prompt: 'Print shop selling posters of African cities', mustHave: ['home', 'collections', 'product page', 'sizes', 'cart'] },

    // Dashboards
    { id: 'dash-01', category: 'dashboard', kind: 'webApp', prompt: 'Sales dashboard for my small team: revenue this month, top products, deals in progress', mustHave: ['kpi cards', 'revenue chart', 'top products table', 'deals list'] },
    { id: 'dash-02', category: 'dashboard', kind: 'webApp', prompt: 'Admin panel for my online shop to see orders and change their status', mustHave: ['orders table', 'filters', 'order detail', 'status change'] },
    { id: 'dash-03', category: 'dashboard', kind: 'webApp', prompt: 'Analytics dashboard for website traffic like visitors, sources and top pages', mustHave: ['kpi cards', 'traffic chart', 'sources breakdown', 'top pages table', 'date range'] },
    { id: 'dash-04', category: 'dashboard', kind: 'webApp', prompt: 'Gym owner dashboard: members, check-ins today, memberships expiring soon', mustHave: ['kpi cards', 'members list', 'check-ins', 'expiring list'] },
    { id: 'dash-05', category: 'dashboard', kind: 'webApp', prompt: 'Personal finance dashboard with spending by category and monthly budget', mustHave: ['balance', 'spending chart', 'categories', 'budget progress', 'transactions'] },
    { id: 'dash-06', category: 'dashboard', kind: 'webApp', prompt: 'Support team dashboard showing open tickets, response times and who is on shift', mustHave: ['kpi cards', 'tickets table', 'response time chart', 'team on shift'] },
    { id: 'dash-07', category: 'dashboard', kind: 'webApp', prompt: 'Inventory dashboard for a warehouse with low stock alerts', mustHave: ['stock table', 'low stock alerts', 'search', 'item detail'] },
    { id: 'dash-08', category: 'dashboard', kind: 'webApp', prompt: 'School dashboard for teachers: class attendance and grades', mustHave: ['classes', 'attendance', 'grades table', 'student detail'] },
    { id: 'dash-09', category: 'dashboard', kind: 'webApp', prompt: 'Social media scheduler dashboard with a calendar of upcoming posts', mustHave: ['calendar', 'post list', 'create post', 'account switcher'] },
    { id: 'dash-10', category: 'dashboard', kind: 'webApp', prompt: 'Property manager dashboard: units, tenants, rent paid and late', mustHave: ['kpi cards', 'units list', 'tenants', 'rent status'] },

    // Web apps
    { id: 'app-01', category: 'webApp', kind: 'webApp', prompt: 'Simple to-do app with projects and due dates', mustHave: ['sign in', 'project list', 'task list', 'add task', 'due dates'] },
    { id: 'app-02', category: 'webApp', kind: 'webApp', prompt: 'Booking app for my tutoring business: students pick a slot and pay', mustHave: ['home', 'availability calendar', 'booking flow', 'my bookings', 'sign in'] },
    { id: 'app-03', category: 'webApp', kind: 'webApp', prompt: 'Marketplace where people in my town can sell second hand furniture', mustHave: ['listings', 'listing detail', 'create listing', 'search', 'profile'] },
    { id: 'app-04', category: 'webApp', kind: 'webApp', prompt: 'Recipe app where I save recipes and make a weekly meal plan', mustHave: ['recipe list', 'recipe detail', 'add recipe', 'meal planner', 'shopping list'] },
    { id: 'app-05', category: 'webApp', kind: 'webApp', prompt: 'Habit tracker with streaks', mustHave: ['habit list', 'check off today', 'streaks', 'add habit', 'stats'] },
    { id: 'app-06', category: 'webApp', kind: 'webApp', prompt: 'A job board for remote design jobs', mustHave: ['job list with filters', 'job detail', 'post a job', 'company page'] },
    { id: 'app-07', category: 'webApp', kind: 'webApp', prompt: 'Community forum for local gardeners', mustHave: ['topics', 'thread', 'new post', 'profile', 'sign in'] },
    { id: 'app-08', category: 'webApp', kind: 'webApp', prompt: 'Client portal for my agency where clients see project progress and invoices', mustHave: ['sign in', 'projects', 'project timeline', 'invoices', 'messages'] },
    { id: 'app-09', category: 'webApp', kind: 'webApp', prompt: 'Event ticketing app: list events, buy tickets, show my tickets with a QR code', mustHave: ['events', 'event detail', 'checkout', 'my tickets', 'qr code'] },
    { id: 'app-10', category: 'webApp', kind: 'webApp', prompt: 'Expense splitting app for trips with friends', mustHave: ['trips', 'add expense', 'balances', 'settle up', 'members'] },

    // Mobile apps (Expo): judged on a phone in Expo Go as well as on the canvas
    { id: 'mobile-01', category: 'mobileApp', kind: 'mobileApp', prompt: 'A phone app for my gym where members see the class timetable and book a spot', mustHave: ['timetable', 'class detail', 'booking', 'my bookings', 'tab navigation'] },
    { id: 'mobile-02', category: 'mobileApp', kind: 'mobileApp', prompt: 'habit tracker app with streaks and a reminder time for each habit', mustHave: ['today list', 'check off', 'streaks', 'add habit', 'reminder time'] },
    { id: 'mobile-03', category: 'mobileApp', kind: 'mobileApp', prompt: 'Ordering app for my coffee shop: browse the menu, customise a drink, pay and pick up', mustHave: ['menu', 'item detail with options', 'cart', 'checkout', 'order status'] },
    { id: 'mobile-04', category: 'mobileApp', kind: 'mobileApp', prompt: 'An app to log my runs with distance, time and a weekly summary', mustHave: ['run list', 'add run', 'run detail', 'weekly summary', 'stats'] },
    { id: 'mobile-05', category: 'mobileApp', kind: 'mobileApp', prompt: 'Recipe app with categories, favourites and a step by step cooking mode', mustHave: ['categories', 'recipe list', 'recipe detail', 'favourites', 'cooking mode'] },
    { id: 'mobile-06', category: 'mobileApp', kind: 'mobileApp', prompt: 'app for our church with sermons, events and a way to give', mustHave: ['home', 'sermons', 'events', 'event detail', 'give'] },
    { id: 'mobile-07', category: 'mobileApp', kind: 'mobileApp', prompt: 'Budget app: add expenses quickly, see spending by category this month', mustHave: ['quick add', 'transactions', 'categories', 'monthly chart', 'budget'] },
    { id: 'mobile-08', category: 'mobileApp', kind: 'mobileApp', prompt: 'Language flashcards app for learning Swahili with daily practice', mustHave: ['decks', 'flashcard review', 'progress', 'daily goal', 'settings'] },
    { id: 'mobile-09', category: 'mobileApp', kind: 'mobileApp', prompt: 'App for my salon where clients pick a stylist and book an appointment', mustHave: ['services', 'stylists', 'time slot picker', 'booking confirmation', 'my appointments'] },
    { id: 'mobile-10', category: 'mobileApp', kind: 'mobileApp', prompt: 'Event app for a 2-day tech conference in Lagos: schedule, speakers, my agenda', mustHave: ['schedule by day', 'session detail', 'speakers', 'my agenda', 'venue info'] },
];
