// Preview catalog used ONLY when Supabase has zero destinations yet.
// Run supabase/seed_destinations.sql in Supabase SQL Editor (or add destinations
// via the Admin Dashboard) and real database records automatically replace these.

export const STARTER_DESTINATIONS = [
  {
    id: 'starter-goa',
    isStarterPreview: true,
    name: 'Goa',
    location: 'North & South Goa',
    country: 'India',
    description:
      'Sun-drenched beaches, Portuguese heritage lanes, vibrant beach cafes, dolphin cruises, and golden Arabian Sea sunsets crafted for fun group departures.',
    category: 'Beach',
    bestTime: 'November – February',
    images: [
      'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1000&q=80'
    ],
    status: 'published',
    trips: [
      {
        id: 'starter-trip-goa',
        isStarterPreview: true,
        destinationId: 'starter-goa',
        title: 'Goa Coastal Group Escape',
        description:
          'Explore Baga, Calangute, Aguada Fort, Fontainhas Latin Quarter, and South Goa serene coves with fellow solo travellers and friends. Includes boutique beachside stay, breakfast, guided sightseeing, and curated evening socials.',
        startDate: '2027-01-15',
        endDate: '2027-01-18',
        duration: '4 Days / 3 Nights',
        basePrice: 7499,
        totalSeats: 24,
        availableSeats: 18,
        pickupLocation: 'Bengaluru Majestic / Goa Airport',
        dropLocation: 'Bengaluru Majestic / Goa Airport',
        images: [
          'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80'
        ],
        transportOptions: {
          bus: { enabled: true, acType: 'AC Sleeper Volvo', vehicleDetails: 'Volvo Multi-Axle Semi-Sleeper', pickupLocation: 'Majestic Bus Terminal, Bengaluru', departureTime: '08:30 PM', price: 1800, availableSeats: 14 },
          car: { enabled: true, vehicleType: 'AC SUV / Innova Crysta', seatingCapacity: 6, pickupLocation: 'MG Road / Goa Airport', departureTime: '06:00 AM', price: 3200, availableSeats: 4 }
        },
        status: 'Booking Open',
        itinerary: [
          { dayNumber: 1, title: 'Arrival & North Goa Sunset', activities: 'Check-in at beachside resort, welcome brunch, Chapora Fort viewpoint, Vagator & Anjuna beach sunset hangout, and group icebreaker dinner.' },
          { dayNumber: 2, title: 'Water Sports & Fort Aguada', activities: 'Breakfast, optional parasailing & jet-ski at Calangute/Baga, Fort Aguada lighthouse tour, Candolim stroll, and evening live-music cafe visit.' },
          { dayNumber: 3, title: 'Old Goa Heritage & Fontainhas', activities: 'Basilica of Bom Jesus, Fontainhas colorful Latin Quarter walking tour, Mandovi River sunset cruise, and local Goan seafood tasting.' },
          { dayNumber: 4, title: 'South Goa Serenity & Departure', activities: 'Morning beach yoga & Colva shoreline walk, souvenir shopping at Panjim market, checkout and comfortable return transfer.' }
        ],
        accommodation: {
          hotelName: 'Palm Breeze Boutique Beach Resort',
          address: 'Calangute-Baga Road, North Goa',
          roomDetails: 'Deluxe AC Twin/Triple Sharing Rooms with private balcony, pool access, Wi-Fi, and complimentary breakfast.',
          checkInTime: '12:00 PM',
          checkOutTime: '10:00 AM',
          includedInPrice: true
        },
        safety: {
          emergencyContact: '112 / Goa Tourist Police: 1800-833-1990',
          organizerContact: '+91 98765 43210',
          driverContact: '+91 98450 11223',
          hotelContact: '+91 832 227 8900',
          pickupDropInfo: 'Shared AC pickup from Bengaluru Majestic (previous night) or Madgaon/Thivim station & GOI Airport.',
          guidelines: 'Carry valid Govt. photo ID (Aadhaar/Passport), swimwear, sunscreen, and reusable water bottle. Respect beach lifeguard flags and group timings.'
        },
        groupName: 'Goa Coastal Explorers'
      }
    ]
  },
  {
    id: 'starter-pondicherry',
    isStarterPreview: true,
    name: 'Pondicherry',
    location: 'White Town & Auroville, Puducherry',
    country: 'India',
    description:
      'Charming French colonial architecture, serene Promenade mornings, artisanal cafes, colorful bougainvillea streets, and tranquil coastal cycling routes.',
    category: 'Heritage',
    bestTime: 'October – March',
    images: [
      'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=80'
    ],
    status: 'published',
    trips: [
      {
        id: 'starter-trip-pondicherry',
        isStarterPreview: true,
        destinationId: 'starter-pondicherry',
        title: 'French Quarter & Coastal Getaway',
        description:
          'Slow-paced coastal group escape combining White Town heritage walks, Auroville & Matrimandir visit, Paradise Beach boat ride, and curated French bakery hopping.',
        startDate: '2027-01-22',
        endDate: '2027-01-24',
        duration: '3 Days / 2 Nights',
        basePrice: 5999,
        totalSeats: 20,
        availableSeats: 15,
        pickupLocation: 'Chennai / Bengaluru Pickup',
        dropLocation: 'Chennai / Bengaluru Drop',
        images: [
          'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=80'
        ],
        transportOptions: {
          bus: { enabled: true, acType: 'AC Pushback Coach', vehicleDetails: '35-Seater Luxury AC Coach', pickupLocation: 'Shantinagar / Guindy', departureTime: '10:00 PM', price: 1200, availableSeats: 11 },
          car: { enabled: true, vehicleType: 'AC Sedan / Ertiga', seatingCapacity: 4, pickupLocation: 'City Center Doorstep', departureTime: '05:30 AM', price: 2400, availableSeats: 4 }
        },
        status: 'Booking Open',
        itinerary: [
          { dayNumber: 1, title: 'White Town & Promenade Stroll', activities: 'Arrive in Pondicherry, boutique hotel check-in, guided French Quarter cycling/walking tour, Sri Aurobindo Ashram visit, Rock Beach sunset walk, and cafe dinner.' },
          { dayNumber: 2, title: 'Auroville & Paradise Beach', activities: 'Morning trip to Auroville & Matrimandir viewpoint, pottery workshop option, afternoon boat ride to Chunnambar & Paradise Beach, evening group games.' },
          { dayNumber: 3, title: 'Serenity Beach & Cafes', activities: 'Sunrise at Serenity Beach, French bakery brunch, local craft shopping on Mission Street, and departure.' }
        ],
        accommodation: {
          hotelName: 'Villa de Lumiere Heritage Stay',
          address: 'Rue Romain Rolland, White Town, Puducherry',
          roomDetails: 'Colonial-style AC Courtyard Twin/Triple Rooms with Wi-Fi, terrace seating, and continental breakfast.',
          checkInTime: '12:30 PM',
          checkOutTime: '10:30 AM',
          includedInPrice: true
        },
        safety: {
          emergencyContact: '112 / Puducherry Helpline: 1031',
          organizerContact: '+91 98765 43211',
          driverContact: '+91 98450 22334',
          hotelContact: '+91 413 222 4567',
          pickupDropInfo: 'Pickup available from Bengaluru (overnight) and Chennai ECR highway pickup points.',
          guidelines: 'Pack light cotton clothing, sunglasses, hat, and comfortable walking shoes. Maintain quietness inside Auroville and Ashram premises.'
        },
        groupName: 'Pondicherry Heritage Circle'
      }
    ]
  },
  {
    id: 'starter-ooty',
    isStarterPreview: true,
    name: 'Ooty',
    location: 'Nilgiri Hills, Tamil Nadu',
    country: 'India',
    description:
      'Misty emerald tea gardens, pine-lined winding roads, historic toy train views, serene lakes, and crisp mountain air in the Queen of Hill Stations.',
    category: 'Hill Station',
    bestTime: 'October – June',
    images: [
      'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80'
    ],
    status: 'published',
    trips: [
      {
        id: 'starter-trip-ooty',
        isStarterPreview: true,
        destinationId: 'starter-ooty',
        title: 'Ooty & Coonoor Tea Trails',
        description:
          'A refreshing hill-station group trip featuring Doddabetta Peak, Pykara Lake, Nilgiri Mountain Railway ride, Pine Forest photography, and cozy bonfire evenings.',
        startDate: '2027-02-05',
        endDate: '2027-02-07',
        duration: '3 Days / 2 Nights',
        basePrice: 5499,
        totalSeats: 22,
        availableSeats: 16,
        pickupLocation: 'Bengaluru / Coimbatore',
        dropLocation: 'Bengaluru / Coimbatore',
        images: [
          'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1000&q=80'
        ],
        transportOptions: {
          bus: { enabled: true, acType: 'Semi-Sleeper / Tempo Traveller', vehicleDetails: 'Executive Hill-Route Coach', pickupLocation: 'Silk Board / Indiranagar, Bengaluru', departureTime: '09:30 PM', price: 1100, availableSeats: 12 },
          car: { enabled: true, vehicleType: 'AC SUV / Innova', seatingCapacity: 6, pickupLocation: 'Bengaluru / Coimbatore Junction', departureTime: '06:00 AM', price: 2500, availableSeats: 4 }
        },
        status: 'Booking Open',
        itinerary: [
          { dayNumber: 1, title: 'Ooty Lake & Botanical Gardens', activities: 'Scenic drive through Bandipur forest route, check-in to hillside cottage, Government Botanical Garden, Ooty Lake boating, and bonfire dinner.' },
          { dayNumber: 2, title: 'Doddabetta, Tea Factory & Coonoor', activities: "Sunrise at Doddabetta Peak, tea factory & chocolate tasting, scenic ride to Coonoor, Sim's Park & Dolphin's Nose viewpoint." },
          { dayNumber: 3, title: 'Pykara Falls & Pine Forest', activities: 'Shooting Point (Wenlock Downs), Pine Forest walk, Pykara Waterfalls & Boat House, return journey.' }
        ],
        accommodation: {
          hotelName: 'Nilgiri Mist Valley Resort',
          address: 'Charring Cross Road, Ooty, Tamil Nadu',
          roomDetails: 'Cozy Valley-View Twin/Triple Rooms with room heater option, hot water, bonfire lawn, and buffet breakfast.',
          checkInTime: '12:00 PM',
          checkOutTime: '10:00 AM',
          includedInPrice: true
        },
        safety: {
          emergencyContact: '112 / Nilgiris Control Room: 1077',
          organizerContact: '+91 98765 43212',
          driverContact: '+91 98450 33445',
          hotelContact: '+91 423 244 7788',
          pickupDropInfo: 'Overnight departure from Bengaluru via Mysuru-Bandipur; Coimbatore pickup available on Day 1 morning.',
          guidelines: 'Carry warm jackets, motion-sickness tablets for hairpin bends, comfortable trekking shoes, and valid ID proof. Avoid plastic waste in eco-zones.'
        },
        groupName: 'Nilgiri Mist Travellers'
      }
    ]
  },
  {
    id: 'starter-coorg',
    isStarterPreview: true,
    name: 'Coorg',
    location: 'Kodagu, Karnataka',
    country: 'India',
    description:
      'Lush coffee plantations, roaring waterfalls, golden monasteries, misty peaks, and authentic Kodava hospitality in the Scotland of India.',
    category: 'Nature',
    bestTime: 'October – March',
    images: [
      'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80'
    ],
    status: 'published',
    trips: [
      {
        id: 'starter-trip-coorg',
        isStarterPreview: true,
        destinationId: 'starter-coorg',
        title: 'Coorg Coffee Estate & Waterfalls Trek',
        description:
          'Unwind amidst emerald coffee estates in Madikeri & Kushalnagar. Visit Abbey Falls, Mandalpatti sunrise ridge, Dubare Elephant Camp, and Namdroling Golden Temple.',
        startDate: '2027-02-12',
        endDate: '2027-02-14',
        duration: '3 Days / 2 Nights',
        basePrice: 5799,
        totalSeats: 20,
        availableSeats: 14,
        pickupLocation: 'Bengaluru / Mysuru',
        dropLocation: 'Bengaluru / Mysuru',
        images: [
          'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=80'
        ],
        transportOptions: {
          bus: { enabled: true, acType: 'AC Pushback Traveller', vehicleDetails: '20-Seater Luxury Tempo Traveller', pickupLocation: 'Majestic / RR Nagar, Bengaluru', departureTime: '10:30 PM', price: 1000, availableSeats: 10 },
          car: { enabled: true, vehicleType: 'AC SUV / XUV', seatingCapacity: 6, pickupLocation: 'Bengaluru / Mysuru Junction', departureTime: '05:30 AM', price: 2300, availableSeats: 4 }
        },
        status: 'Booking Open',
        itinerary: [
          { dayNumber: 1, title: "Abbey Falls & Raja's Seat Sunset", activities: "Morning arrival at coffee-estate homestay, fresh Kodava breakfast, Abbey Falls walk, Omkareshwara Temple, Madikeri Fort, and Raja's Seat golden sunset." },
          { dayNumber: 2, title: 'Mandalpatti Jeep Ride & Estate Trail', activities: 'Early-morning 4x4 jeep excursion to Mandalpatti viewpoint, guided coffee & spice plantation walk, campfire, and group storytelling night.' },
          { dayNumber: 3, title: 'Dubare Camp & Golden Temple', activities: 'Visit Dubare Elephant Camp by the Kaveri river, Namdroling Monastery (Golden Temple) in Bylakuppe, local coffee shopping, and return drive.' }
        ],
        accommodation: {
          hotelName: 'Kodagu Estate Retreat & Homestay',
          address: 'Stuart Hill Road, Madikeri, Coorg',
          roomDetails: 'Estate-view Cottage Twin/Triple Sharing Rooms surrounded by coffee shrubs, evening bonfire, Wi-Fi, and homemade breakfast.',
          checkInTime: '12:00 PM',
          checkOutTime: '10:00 AM',
          includedInPrice: true
        },
        safety: {
          emergencyContact: '112 / Kodagu Police: 08272-228330',
          organizerContact: '+91 98765 43213',
          driverContact: '+91 98450 44556',
          hotelContact: '+91 8272 225 600',
          pickupDropInfo: 'Group pickup from Bengaluru (Majestic, Silk Board, Kengeri) and Mysuru Columbia Asia Circle.',
          guidelines: 'Wear grip-friendly shoes for waterfall trails, bring a light rain jacket, insect repellent, and power bank. Do not litter inside coffee estates.'
        },
        groupName: 'Coorg Coffee & Mist Crew'
      }
    ]
  },
  {
    id: 'starter-jaipur',
    isStarterPreview: true,
    name: 'Jaipur',
    location: 'Pink City, Rajasthan',
    country: 'India',
    description:
      'Majestic Rajputana forts, rose-pink palaces, bustling spice bazaars, sunset ramparts at Nahargarh, and rich royal Rajasthani culture.',
    category: 'Heritage',
    bestTime: 'October – March',
    images: [
      'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1000&q=80'
    ],
    status: 'published',
    trips: [
      {
        id: 'starter-trip-jaipur',
        isStarterPreview: true,
        destinationId: 'starter-jaipur',
        title: 'Royal Jaipur Heritage Group Tour',
        description:
          'Walk through centuries of royal history across Amer Fort, Hawa Mahal, City Palace, Jantar Mantar, Jal Mahal, and Nahargarh sunset viewpoint with a friendly group and heritage guide.',
        startDate: '2027-02-19',
        endDate: '2027-02-22',
        duration: '4 Days / 3 Nights',
        basePrice: 8499,
        totalSeats: 25,
        availableSeats: 19,
        pickupLocation: 'Delhi / Jaipur Airport & Junction',
        dropLocation: 'Delhi / Jaipur Airport & Junction',
        images: [
          'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1000&q=80'
        ],
        transportOptions: {
          bus: { enabled: true, acType: 'AC Volvo Highway Coach', vehicleDetails: 'Volvo B11R Luxury Coach', pickupLocation: 'Dhaula Kuan / Gurugram, Delhi NCR', departureTime: '06:00 AM', price: 1500, availableSeats: 15 },
          car: { enabled: true, vehicleType: 'AC SUV / Crysta', seatingCapacity: 6, pickupLocation: 'Jaipur Airport / Railway Station', departureTime: '09:00 AM', price: 2900, availableSeats: 4 }
        },
        status: 'Booking Open',
        itinerary: [
          { dayNumber: 1, title: 'Pink City Landmarks & Bazaar Walk', activities: 'Arrival & heritage haveli check-in, Hawa Mahal facade photo walk, Jantar Mantar observatory, City Palace courtyard tour, and Johari Bazaar street food evening.' },
          { dayNumber: 2, title: 'Amer Fort, Jal Mahal & Nahargarh', activities: 'Morning ascent to Amer Fort & Sheesh Mahal, Panna Meena ka Kund stepwell, Jal Mahal lake stop, and golden-hour panorama at Nahargarh Fort.' },
          { dayNumber: 3, title: 'Jaigarh Fort & Rajasthani Culture', activities: 'Jaigarh Fort ramparts & Jaivana cannon, Patrika Gate colorful arches, block-printing workshop option, and Chokhi Dhani cultural dinner.' },
          { dayNumber: 4, title: 'Albert Hall & Departure', activities: 'Morning visit to Albert Hall Museum & Bapu Bazaar souvenir shopping, hotel checkout, and group return drop.' }
        ],
        accommodation: {
          hotelName: 'Rathore Haveli Heritage Hotel',
          address: 'Bani Park, Jaipur, Rajasthan',
          roomDetails: 'Traditional Rajasthani AC Twin/Triple Rooms with rooftop fort-view cafe, Wi-Fi, swimming pool, and breakfast buffet.',
          checkInTime: '12:00 PM',
          checkOutTime: '11:00 AM',
          includedInPrice: true
        },
        safety: {
          emergencyContact: '112 / Rajasthan Tourist Helpline: 1800-103-3500',
          organizerContact: '+91 98765 43214',
          driverContact: '+91 98450 55667',
          hotelContact: '+91 141 220 4567',
          pickupDropInfo: 'Shared highway coach from Delhi NCR or direct meet-up at Jaipur Airport (JAI) & Jaipur Junction.',
          guidelines: 'Wear breathable fabrics, sun hat, and sturdy walking shoes for fort climbs. Carry cash/UPI for bazaar shopping and modest attire for temple visits.'
        },
        groupName: 'Royal Jaipur Explorers'
      }
    ]
  }
];
