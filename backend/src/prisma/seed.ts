import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { db } from './db.js';

const DEMO_PASSWORD = 'PetCare123';

const demoUsers = [
  {
    name: 'Ahmed Mohamed',
    email: 'owner@petcarehub.demo',
    phone: '+20 100 111 2233',
    role: 'PET_OWNER' as const,
  },
  {
    name: 'Dr. Mariam Ahmed',
    email: 'vet@petcarehub.demo',
    phone: '+20 100 222 3344',
    role: 'VETERINARIAN' as const,
  },
  {
    name: 'Sara Mahmoud',
    email: 'shelter@petcarehub.demo',
    phone: '+20 100 333 4455',
    role: 'SHELTER_STAFF' as const,
  },
  {
    name: 'Omar Khaled',
    email: 'shop@petcarehub.demo',
    phone: '+20 100 444 5566',
    role: 'PET_SHOP_OWNER' as const,
  },
  {
    name: 'Nour Ali',
    email: 'provider@petcarehub.demo',
    phone: '+20 100 555 6677',
    role: 'SERVICE_PROVIDER' as const,
  },
  {
    name: 'Youssef Ibrahim',
    email: 'admin@petcarehub.demo',
    phone: '+20 100 666 7788',
    role: 'ADMINISTRATOR' as const,
  },
];

const adoptablePets = [
  {
    name: 'Pancho',
    species: 'Dog',
    breed: 'French Bulldog',
    age: '2 years',
    sex: 'Male',
    healthStatus: 'Healthy & Vaccinated',
    temperament: 'Affectionate, playful and people-loving',
    description: 'Pancho loves short strolls, belly rubs, and relaxing beside his favorite humans.',
    imageUrl: 'https://images.unsplash.com/photo-1517849845537-4d257902454a?w=700&q=85',
    cardColor: '#78bfd2',
    adoptionFee: '500.00',
  },
  {
    name: 'Ms. Milly',
    species: 'Dog',
    breed: 'Mixed Breed',
    age: '1 year',
    sex: 'Female',
    healthStatus: 'Vaccinated & Dewormed',
    temperament: 'Gentle, friendly and great with families',
    description: 'Sweet companion who warms up quickly and enjoys indoor cuddles.',
    imageUrl: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=700&q=85',
    cardColor: '#ffd83e',
    adoptionFee: '500.00',
  },
  {
    name: 'Ringo',
    species: 'Dog',
    breed: 'Golden Retriever',
    age: '1 year',
    sex: 'Male',
    healthStatus: 'Up to date on vaccines',
    temperament: 'Sociable, sweet and loves children',
    description: 'Energetic Golden Retriever ready for an active family.',
    imageUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=700&q=85',
    cardColor: '#a8dc9c',
    adoptionFee: '500.00',
  },
  {
    name: 'William III',
    species: 'Dog',
    breed: 'Corgi',
    age: '2 years',
    sex: 'Male',
    healthStatus: 'Healthy & Microchipped',
    temperament: 'Cheerful, confident and cuddly',
    description: 'Smart little Corgi who learns tricks fast and loves playtime.',
    imageUrl: 'https://images.unsplash.com/photo-1551717743-49959800b1f6?w=700&q=85',
    cardColor: '#83dce5',
    adoptionFee: '500.00',
  },
  {
    name: 'Axel',
    species: 'Dog',
    breed: 'Pug',
    age: '4 years',
    sex: 'Male',
    healthStatus: 'Healthy & Checked',
    temperament: 'Calm, loving and happy indoors',
    description: 'Easygoing Pug looking for a cozy apartment home.',
    imageUrl: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=700&q=85',
    cardColor: '#ef514b',
    adoptionFee: '500.00',
  },
  {
    name: 'Queen Sofia',
    species: 'Cat',
    breed: 'White Domestic Shorthair',
    age: '1 year',
    sex: 'Female',
    healthStatus: 'Vaccinated & Spayed',
    temperament: 'Quiet, affectionate and gentle',
    description: 'Loves sunlit windowsills and quiet evenings.',
    imageUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=700&q=85',
    cardColor: '#d9d4cc',
    adoptionFee: '500.00',
  },
  {
    name: 'Mango',
    species: 'Cat',
    breed: 'Ginger Tabby',
    age: '3 years',
    sex: 'Male',
    healthStatus: 'Vaccinated & Neutered',
    temperament: 'Friendly, curious and relaxed',
    description: 'A social tabby who greets visitors at the door.',
    imageUrl: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?w=700&q=85',
    cardColor: '#ff986e',
    adoptionFee: '500.00',
  },
  {
    name: 'Coco',
    species: 'Cat',
    breed: 'Calico',
    age: '8 months',
    sex: 'Female',
    healthStatus: 'Healthy & Vaccinated',
    temperament: 'Playful, social and gentle',
    description: 'Curious young Calico who adores feather toys.',
    imageUrl: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?w=700&q=85',
    cardColor: '#b5e7e9',
    adoptionFee: '500.00',
  },
  {
    name: 'Maple',
    species: 'Rabbit',
    breed: 'Lop Rabbit',
    age: '10 months',
    sex: 'Female',
    healthStatus: 'Vet checked & Healthy',
    temperament: 'Quiet, sweet and enjoys gentle handling',
    description: 'Loves fresh hay, leafy greens, and cozy hideouts.',
    imageUrl: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?w=700&q=85',
    cardColor: '#d8efce',
    adoptionFee: '500.00',
  },
  {
    name: 'Coco Bean',
    species: 'Guinea Pig',
    breed: 'American Guinea Pig',
    age: '1 year',
    sex: 'Female',
    healthStatus: 'Healthy & Checked',
    temperament: 'Social, gentle and happiest with company',
    description: 'Friendly guinea pig who chirps happily at snack time.',
    imageUrl: 'https://images.unsplash.com/photo-1548767797-d8c844163c4c?w=700&q=85',
    cardColor: '#ffe0d3',
    adoptionFee: '500.00',
  },
  {
    name: 'Sunny',
    species: 'Bird',
    breed: 'Budgerigar',
    age: '9 months',
    sex: 'Male',
    healthStatus: 'Avian vet checked',
    temperament: 'Cheerful, curious and people-friendly',
    description: 'Bright budgie who loves singing in the morning.',
    imageUrl: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=700&q=85',
    cardColor: '#fff0a6',
    adoptionFee: '500.00',
  },
  {
    name: 'Peanut',
    species: 'Hamster',
    breed: 'Syrian Hamster',
    age: '6 months',
    sex: 'Male',
    healthStatus: 'Healthy',
    temperament: 'Calm, curious and easy to care for',
    description: 'Adorable Syrian hamster who loves exploring tunnels.',
    imageUrl: 'https://images.unsplash.com/photo-1425082661705-1834bfd09dca?w=700&q=85',
    cardColor: '#e7e4ff',
    adoptionFee: '500.00',
  },
];

const shopProducts = [
  {
    name: 'Cozy Cloud Pet Bed',
    category: 'Dogs & Cats',
    price: '1250.00',
    stock: 18,
    soldCount: 73,
    imageUrl: '/products/cozy-bed.svg',
    description: 'Soft washable bed for a cozy nap.',
  },
  {
    name: 'Daily Bites Dry Food',
    category: 'Dogs',
    price: '680.00',
    stock: 4,
    soldCount: 86,
    imageUrl: '/products/dog-food.svg',
    description: 'Everyday balanced nutrition.',
  },
  {
    name: 'Playtime Ball Set',
    category: 'Dogs',
    price: '320.00',
    stock: 32,
    soldCount: 39,
    imageUrl: '/products/ball-set.svg',
    description: 'Colorful fetch toys for active pups.',
  },
  {
    name: 'Pawfect Travel Kit',
    category: 'Dogs & Cats',
    price: '890.00',
    stock: 14,
    soldCount: 22,
    imageUrl: '/products/travel-kit.svg',
    description: 'Travel essentials for little adventures.',
  },
  {
    name: 'Feather Wand Toy',
    category: 'Cats',
    price: '180.00',
    stock: 7,
    soldCount: 61,
    imageUrl: '/products/feather-wand.svg',
    description: 'Interactive play for curious cats.',
  },
  {
    name: 'Scratching Lounge',
    category: 'Cats',
    price: '990.00',
    stock: 11,
    soldCount: 19,
    imageUrl: '/products/scratching-lounge.svg',
    description: 'A comfy place to scratch and snooze.',
  },
  {
    name: 'Kitten Starter Food',
    category: 'Cats',
    price: '420.00',
    stock: 25,
    soldCount: 34,
    imageUrl: '/products/kitten-food.svg',
    description: 'A tasty everyday kitten meal.',
  },
  {
    name: 'Adjustable Cat Collar',
    category: 'Cats',
    price: '150.00',
    stock: 29,
    soldCount: 17,
    imageUrl: '/products/cat-collar.svg',
    description: 'Lightweight collar with a safety clasp.',
  },
  {
    name: 'Rabbit Hay Bundle',
    category: 'Rabbits',
    price: '260.00',
    stock: 18,
    soldCount: 44,
    imageUrl: '/products/rabbit-hay.svg',
    description: 'Fresh hay for daily feeding.',
  },
  {
    name: 'Bunny Hideout House',
    category: 'Rabbits',
    price: '590.00',
    stock: 12,
    soldCount: 15,
    imageUrl: '/products/bunny-house.svg',
    description: 'A quiet hideaway for small pets.',
  },
  {
    name: 'Guinea Pig Cozy Tunnel',
    category: 'Small Pets',
    price: '350.00',
    stock: 16,
    soldCount: 14,
    imageUrl: '/products/guinea-tunnel.svg',
    description: 'Soft tunnel for exploring and resting.',
  },
  {
    name: 'Small Pet Care Pack',
    category: 'Small Pets',
    price: '390.00',
    stock: 20,
    soldCount: 12,
    imageUrl: '/products/small-care-pack.svg',
    description: 'Everyday habitat care essentials.',
  },
  {
    name: 'Budgie Perch Set',
    category: 'Birds',
    price: '240.00',
    stock: 22,
    soldCount: 18,
    imageUrl: '/products/budgie-perch.svg',
    description: 'Natural perches for happy feet.',
  },
  {
    name: 'Bird Seed Mix',
    category: 'Birds',
    price: '190.00',
    stock: 24,
    soldCount: 28,
    imageUrl: '/products/bird-seed.svg',
    description: 'A seed blend for pet birds.',
  },
  {
    name: 'Pet Grooming Brush',
    category: 'Dogs & Cats',
    price: '275.00',
    stock: 19,
    soldCount: 25,
    imageUrl: '/products/groom-brush.svg',
    description: 'Gentle brushing for a healthy coat.',
  },
  {
    name: 'Stainless Food Bowl',
    category: 'Dogs & Cats',
    price: '210.00',
    stock: 30,
    soldCount: 31,
    imageUrl: '/products/food-bowl.svg',
    description: 'Easy-clean everyday feeding bowl.',
  },
];

async function seed() {
  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 12);
  const usersByEmail = new Map<string, { id: number; email: string; role: string }>();

  for (const u of demoUsers) {
    let existing = await db.orm.public.User.where((row) => row.email.eq(u.email)).first();
    if (!existing) {
      existing = await db.orm.public.User.create({
        name: u.name,
        email: u.email,
        password: hashedPassword,
        phone: u.phone,
        role: u.role,
        status: 'ACTIVE',
      });
    }
    usersByEmail.set(u.email, existing);
  }

  const shelterUser = usersByEmail.get('shelter@petcarehub.demo')!;
  const shopOwner = usersByEmail.get('shop@petcarehub.demo')!;
  const petOwner = usersByEmail.get('owner@petcarehub.demo')!;
  const vetUser = usersByEmail.get('vet@petcarehub.demo')!;
  const providerUser = usersByEmail.get('provider@petcarehub.demo')!;
  const adminUser = usersByEmail.get('admin@petcarehub.demo')!;

  // Seed default VetAvailability for Dr. Mariam Ahmed
  const existingAvail = await db.orm.public.VetAvailability
    .where((v) => v.veterinarianId.eq(vetUser.id))
    .first();
  if (!existingAvail) {
    await db.orm.public.VetAvailability.create({
      veterinarianId: vetUser.id,
      clinicName: 'Dr. Mariam Ahmed · Veterinary Clinic',
      openHours: JSON.stringify([
        '09:00 AM',
        '10:30 AM',
        '12:00 PM',
        '02:00 PM',
        '03:30 PM',
      ]),
    });
  }

  // Seed 8 real PetCare Services under Service Provider
  const seedServices = [
    {
      name: 'Pet Grooming',
      category: 'Grooming',
      description: 'Baths, brushing, nail trims and fresh little haircuts.',
      price: '350.00',
      emoji: '✂️',
      cardBg: 'bg-purple',
    },
    {
      name: 'Dog Walking',
      category: 'Walking',
      description: 'Safe daily walks, exercise and outdoor adventures.',
      price: '200.00',
      emoji: '🐕',
      cardBg: 'bg-green',
    },
    {
      name: 'Pet Training',
      category: 'Training',
      description: 'Positive, patient training for confident companions.',
      price: '450.00',
      emoji: '🎾',
      cardBg: 'bg-yellow',
    },
    {
      name: 'Veterinary Check-ups',
      category: 'Health',
      description: 'Routine wellness visits and preventive care.',
      price: '500.00',
      emoji: '🩺',
      cardBg: 'bg-blue',
    },
    {
      name: 'Pet Sitting',
      category: 'Care',
      description: 'Kind, reliable care while you are away.',
      price: '300.00',
      emoji: '🏡',
      cardBg: 'bg-coral',
    },
    {
      name: 'Pet Boarding',
      category: 'Boarding',
      description: 'A safe and cozy stay for your furry friend.',
      price: '400.00',
      emoji: '🛏️',
      cardBg: 'bg-green',
    },
    {
      name: 'Dental Care',
      category: 'Health',
      description: 'Oral hygiene support and professional cleaning.',
      price: '350.00',
      emoji: '🦷',
      cardBg: 'bg-purple',
    },
    {
      name: 'Small Pet Care',
      category: 'Care',
      description: 'Gentle care for rabbits, guinea pigs and birds.',
      price: '250.00',
      emoji: '🐰',
      cardBg: 'bg-yellow',
    },
  ];

  let servicesCreated = 0;
  for (const svc of seedServices) {
    const existingSvc = await db.orm.public.PetService
      .where((s) => s.name.eq(svc.name))
      .first();
    if (!existingSvc) {
      await db.orm.public.PetService.create({
        providerId: providerUser.id,
        ...svc,
        isActive: true,
      });
      servicesCreated++;
    }
  }

  // Seed Max the Dog + 1 clinical MedicalRecord for demo Pet Owner if no pets exist yet
  const existingOwnerPet = await db.orm.public.Pet
    .where((p) => p.ownerId.eq(petOwner.id))
    .first();
  if (!existingOwnerPet) {
    const maxPet = await db.orm.public.Pet.create({
      ownerId: petOwner.id,
      name: 'Max',
      species: 'Dog',
      breed: 'Golden Retriever',
      birthDate: new Date('2023-05-14'),
      sex: 'Male',
      weight: '26 kg',
      color: 'Golden cream',
      allergies: 'None known',
      medicalNotes: 'Active, healthy adult dog. Annual booster up to date.',
      vaccinationStatus: 'Up to date',
      notes: 'Loves morning walks and tennis balls.',
      imageUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=700&q=85',
    });

    await db.orm.public.MedicalRecord.create({
      petId: maxPet.id,
      veterinarianId: vetUser.id,
      diagnosis: 'Annual Wellness Exam & Rabies Booster',
      symptoms: 'None — routine preventive check-up',
      treatment: 'Administered annual DHPP + Rabies vaccination; general physical clear.',
      prescription: 'Monthly heartworm & flea preventative chew',
      notes: 'Next routine check-up recommended in 6 months.',
    });
  }

  // Seed default PetShop
  let shop = await db.orm.public.PetShop.where((s) => s.ownerId.eq(shopOwner.id)).first();
  if (!shop) {
    shop = await db.orm.public.PetShop.create({
      name: 'PetCare Hub Official Shop',
      description: 'Curated nutrition, beds, toys, and daily essentials across Egypt.',
      phone: '+20 100 444 5566',
      address: '15 Road 9, Maadi',
      city: 'Cairo',
      isActive: true,
      ownerId: shopOwner.id,
    });
  }

  // Seed Adoption Listings
  let listingsCreated = 0;
  for (const pet of adoptablePets) {
    const existing = await db.orm.public.AdoptionListing
      .where((l) => l.name.eq(pet.name))
      .first();
    if (!existing) {
      await db.orm.public.AdoptionListing.create({
        ...pet,
        status: 'AVAILABLE',
        shelterStaffId: shelterUser.id,
      });
      listingsCreated++;
    }
  }

  // Seed Products
  let productsCreated = 0;
  for (const prod of shopProducts) {
    const existing = await db.orm.public.Product
      .where((p) => p.name.eq(prod.name))
      .first();
    if (!existing) {
      await db.orm.public.Product.create({
        shopId: shop.id,
        name: prod.name,
        category: prod.category,
        description: prod.description,
        price: prod.price,
        stock: prod.stock,
        soldCount: prod.soldCount,
        imageUrl: prod.imageUrl,
        isActive: true,
        isApproved: true,
      });
      productsCreated++;
    }
  }

  // Seed welcome notifications (only if user currently has zero notifications)
  const welcomeSeeds = [
    {
      userId: petOwner.id,
      type: 'SYSTEM' as const,
      title: 'Welcome to PetCare Hub!',
      message: 'Browse adoptable companions, manage your pets, and shop essentials from one dashboard.',
      link: '/owner/dashboard',
    },
    {
      userId: shelterUser.id,
      type: 'SYSTEM' as const,
      title: 'Shelter workspace ready',
      message: '12 adoptable animals are live and ready to receive adoption applications.',
      link: '/shelter/animals',
    },
    {
      userId: shopOwner.id,
      type: 'INVENTORY_ALERT' as const,
      title: 'Low stock alert',
      message: 'Daily Bites Dry Food (4 left) and Feather Wand Toy (7 left) are running low.',
      link: '/shop/products',
    },
    {
      userId: adminUser.id,
      type: 'ADMIN_NOTICE' as const,
      title: 'Platform active',
      message: 'All PetCare Hub modules are connected to PostgreSQL and ready for administration.',
      link: '/admin/dashboard',
    },
  ];

  for (const n of welcomeSeeds) {
    const existing = await db.orm.public.Notification
      .where((row) => row.userId.eq(n.userId))
      .first();
    if (!existing) {
      await db.orm.public.Notification.create({
        userId: n.userId,
        type: n.type,
        title: n.title,
        message: n.message,
        link: n.link,
        isRead: false,
      });
    }
  }

  console.log(
    `Seed complete: ${demoUsers.length} demo users ensured, ${listingsCreated} adoption listings created, ${productsCreated} products created, ${servicesCreated} services created.`
  );
  await db.close();
}

seed().catch(async (error) => {
  console.error('Seed failed:', error);
  await db.close();
  process.exit(1);
});
