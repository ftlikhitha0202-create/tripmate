-- TripMate Starter Destinations & Packages Seed (Idempotent - No Duplicates)
-- Run this ONCE in your Supabase Dashboard -> SQL Editor (safe to re-run).

do $$
declare
  v_goa_id uuid;
  v_pondi_id uuid;
  v_ooty_id uuid;
  v_coorg_id uuid;
  v_jaipur_id uuid;
  v_trip_id uuid;
begin
  -- 1. GOA
  select id into v_goa_id from public.destinations where lower(name) = 'goa' limit 1;
  if v_goa_id is null then
    insert into public.destinations (name, location, country, description, category, best_time, images, status)
    values (
      'Goa',
      'North & South Goa',
      'India',
      'Sun-drenched beaches, Portuguese heritage lanes, vibrant beach cafes, dolphin cruises, and golden Arabian Sea sunsets crafted for fun group departures.',
      'Beach',
      'November – February',
      '[
        "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1000&q=80"
      ]'::jsonb,
      'published'
    )
    returning id into v_goa_id;
  end if;

  select id into v_trip_id from public.trips where destination_id = v_goa_id and lower(title) = 'goa coastal group escape' limit 1;
  if v_trip_id is null then
    insert into public.trips (
      destination_id, title, description, start_date, end_date, duration,
      base_price, total_seats, available_seats, pickup_location, drop_location,
      images, transport_options, status
    ) values (
      v_goa_id,
      'Goa Coastal Group Escape',
      'Explore Baga, Calangute, Aguada Fort, Fontainhas Latin Quarter, and South Goa''s serene coves with fellow solo travellers and friends. Includes boutique beachside stay, breakfast, guided sightseeing, and curated evening socials.',
      '2027-01-15', '2027-01-18', '4 Days / 3 Nights',
      7499, 24, 18, 'Bengaluru Majestic / Goa Airport', 'Bengaluru Majestic / Goa Airport',
      '["https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80"]'::jsonb,
      '{"bus":{"enabled":true,"acType":"AC Sleeper Volvo","vehicleDetails":"Volvo Multi-Axle Semi-Sleeper","pickupLocation":"Majestic Bus Terminal, Bengaluru","departureTime":"08:30 PM","price":1800,"availableSeats":14},"car":{"enabled":true,"vehicleType":"AC SUV / Innova Crysta","seatingCapacity":6,"pickupLocation":"MG Road / Goa Airport","departureTime":"06:00 AM","price":3200,"availableSeats":4}}'::jsonb,
      'Booking Open'
    ) returning id into v_trip_id;

    insert into public.itineraries (trip_id, days) values (
      v_trip_id,
      '[
        {"dayNumber":1,"title":"Arrival & North Goa Sunset","activities":"Check-in at beachside resort, welcome brunch, Chapora Fort viewpoint, Vagator & Anjuna beach sunset hangout, and group icebreaker dinner."},
        {"dayNumber":2,"title":"Water Sports & Fort Aguada","activities":"Breakfast, optional parasailing & jet-ski at Calangute/Baga, Fort Aguada lighthouse tour, Candolim stroll, and evening live-music cafe visit."},
        {"dayNumber":3,"title":"Old Goa Heritage & Fontainhas","activities":"Basilica of Bom Jesus, Fontainhas colorful Latin Quarter walking tour, Mandovi River sunset cruise, and local Goan seafood tasting."},
        {"dayNumber":4,"title":"South Goa Serenity & Departure","activities":"Morning beach yoga & Colva shoreline walk, souvenir shopping at Panjim market, checkout and comfortable return transfer."}
      ]'::jsonb
    ) on conflict (trip_id) do nothing;

    insert into public.accommodations (trip_id, hotel_name, address, room_details, check_in_time, check_out_time, included_in_price) values (
      v_trip_id, 'Palm Breeze Boutique Beach Resort', 'Calangute-Baga Road, North Goa',
      'Deluxe AC Twin/Triple Sharing Rooms with private balcony, pool access, Wi-Fi, and complimentary breakfast.',
      '12:00 PM', '10:00 AM', true
    ) on conflict (trip_id) do nothing;

    insert into public.safety_info (trip_id, emergency_contact, organizer_contact, driver_contact, hotel_contact, pickup_drop_info, guidelines) values (
      v_trip_id, '112 / Goa Tourist Police: 1800-833-1990', '+91 98765 43210', '+91 98450 11223', '+91 832 227 8900',
      'Shared AC pickup from Bengaluru Majestic (previous night) or Madgaon/Thivim station & GOI Airport.',
      'Carry valid Govt. photo ID (Aadhaar/Passport), swimwear, sunscreen, and reusable water bottle. Respect beach lifeguard flags and group timings.'
    ) on conflict (trip_id) do nothing;

    insert into public.travel_groups (trip_id, group_name, destination_id, trip_dates, capacity, status, members) values (
      v_trip_id, 'Goa Coastal Explorers', v_goa_id, '2027-01-15 to 2027-01-18', 24, 'Booking Open', '{}'::jsonb
    ) on conflict (trip_id) do nothing;
  end if;

  -- 2. PONDICHERRY
  select id into v_pondi_id from public.destinations where lower(name) = 'pondicherry' limit 1;
  if v_pondi_id is null then
    insert into public.destinations (name, location, country, description, category, best_time, images, status)
    values (
      'Pondicherry',
      'White Town & Auroville, Puducherry',
      'India',
      'Charming French colonial architecture, serene Promenade mornings, artisanal cafes, colorful bougainvillea streets, and tranquil coastal cycling routes.',
      'Heritage',
      'October – March',
      '[
        "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=80"
      ]'::jsonb,
      'published'
    )
    returning id into v_pondi_id;
  end if;

  select id into v_trip_id from public.trips where destination_id = v_pondi_id and lower(title) = 'french quarter & coastal getaway' limit 1;
  if v_trip_id is null then
    insert into public.trips (
      destination_id, title, description, start_date, end_date, duration,
      base_price, total_seats, available_seats, pickup_location, drop_location,
      images, transport_options, status
    ) values (
      v_pondi_id,
      'French Quarter & Coastal Getaway',
      'Slow-paced coastal group escape combining White Town heritage walks, Auroville & Matrimandir visit, Paradise Beach boat ride, and curated French bakery hopping.',
      '2027-01-22', '2027-01-24', '3 Days / 2 Nights',
      5999, 20, 15, 'Chennai / Bengaluru Pickup', 'Chennai / Bengaluru Drop',
      '["https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=80"]'::jsonb,
      '{"bus":{"enabled":true,"acType":"AC Pushback Coach","vehicleDetails":"35-Seater Luxury AC Coach","pickupLocation":"Shantinagar / Guindy","departureTime":"10:00 PM","price":1200,"availableSeats":11},"car":{"enabled":true,"vehicleType":"AC Sedan / Ertiga","seatingCapacity":4,"pickupLocation":"City Center Doorstep","departureTime":"05:30 AM","price":2400,"availableSeats":4}}'::jsonb,
      'Booking Open'
    ) returning id into v_trip_id;

    insert into public.itineraries (trip_id, days) values (
      v_trip_id,
      '[
        {"dayNumber":1,"title":"White Town & Promenade Stroll","activities":"Arrive in Pondicherry, boutique hotel check-in, guided French Quarter cycling/walking tour, Sri Aurobindo Ashram visit, Rock Beach sunrise/sunset walk, and cafe dinner."},
        {"dayNumber":2,"title":"Auroville & Paradise Beach","activities":"Morning trip to Auroville & Matrimandir viewpoint, pottery workshop option, afternoon boat ride to Chunnambar & Paradise Beach, evening group games."},
        {"dayNumber":3,"title":"Serenity Beach & Cafes","activities":"Sunrise at Serenity Beach, French bakery brunch, local craft shopping on Mission Street, and departure."}
      ]'::jsonb
    ) on conflict (trip_id) do nothing;

    insert into public.accommodations (trip_id, hotel_name, address, room_details, check_in_time, check_out_time, included_in_price) values (
      v_trip_id, 'Villa de Lumiere Heritage Stay', 'Rue Romain Rolland, White Town, Puducherry',
      'Colonial-style AC Courtyard Twin/Triple Rooms with Wi-Fi, terrace seating, and continental breakfast.',
      '12:30 PM', '10:30 AM', true
    ) on conflict (trip_id) do nothing;

    insert into public.safety_info (trip_id, emergency_contact, organizer_contact, driver_contact, hotel_contact, pickup_drop_info, guidelines) values (
      v_trip_id, '112 / Puducherry Helpline: 1031', '+91 98765 43211', '+91 98450 22334', '+91 413 222 4567',
      'Pickup available from Bengaluru (overnight) and Chennai ECR highway pickup points.',
      'Pack light cotton clothing, sunglasses, hat, and comfortable walking shoes. Maintain quietness inside Auroville and Ashram premises.'
    ) on conflict (trip_id) do nothing;

    insert into public.travel_groups (trip_id, group_name, destination_id, trip_dates, capacity, status, members) values (
      v_trip_id, 'Pondicherry Heritage Circle', v_pondi_id, '2027-01-22 to 2027-01-24', 20, 'Booking Open', '{}'::jsonb
    ) on conflict (trip_id) do nothing;
  end if;

  -- 3. OOTY
  select id into v_ooty_id from public.destinations where lower(name) = 'ooty' limit 1;
  if v_ooty_id is null then
    insert into public.destinations (name, location, country, description, category, best_time, images, status)
    values (
      'Ooty',
      'Nilgiri Hills, Tamil Nadu',
      'India',
      'Misty emerald tea gardens, pine-lined winding roads, historic toy train views, serene lakes, and crisp mountain air in the Queen of Hill Stations.',
      'Hill Station',
      'October – June',
      '[
        "https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80"
      ]'::jsonb,
      'published'
    )
    returning id into v_ooty_id;
  end if;

  select id into v_trip_id from public.trips where destination_id = v_ooty_id and lower(title) = 'ooty & coonoor tea trails' limit 1;
  if v_trip_id is null then
    insert into public.trips (
      destination_id, title, description, start_date, end_date, duration,
      base_price, total_seats, available_seats, pickup_location, drop_location,
      images, transport_options, status
    ) values (
      v_ooty_id,
      'Ooty & Coonoor Tea Trails',
      'A refreshing hill-station group trip featuring Doddabetta Peak, Pykara Lake, Nilgiri Mountain Railway ride, Pine Forest photography, and cozy bonfire evenings.',
      '2027-02-05', '2027-02-07', '3 Days / 2 Nights',
      5499, 22, 16, 'Bengaluru / Coimbatore', 'Bengaluru / Coimbatore',
      '["https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1000&q=80"]'::jsonb,
      '{"bus":{"enabled":true,"acType":"Semi-Sleeper / Tempo Traveller","vehicleDetails":"Executive Hill-Route Coach","pickupLocation":"Silk Board / Indiranagar, Bengaluru","departureTime":"09:30 PM","price":1100,"availableSeats":12},"car":{"enabled":true,"vehicleType":"AC SUV / Innova","seatingCapacity":6,"pickupLocation":"Bengaluru / Coimbatore Junction","departureTime":"06:00 AM","price":2500,"availableSeats":4}}'::jsonb,
      'Booking Open'
    ) returning id into v_trip_id;

    insert into public.itineraries (trip_id, days) values (
      v_trip_id,
      '[
        {"dayNumber":1,"title":"Ooty Lake & Botanical Gardens","activities":"Scenic drive through Bandipur forest route, check-in to hillside cottage, Government Botanical Garden, Ooty Lake boating, and bonfire dinner."},
        {"dayNumber":2,"title":"Doddabetta, Tea Factory & Coonoor","activities":"Sunrise at Doddabetta Peak, tea factory & chocolate tasting, scenic ride to Coonoor, Sim''s Park & Dolphin''s Nose viewpoint."},
        {"dayNumber":3,"title":"Pykara Falls & Pine Forest","activities":"Shooting Point (Wenlock Downs), Pine Forest walk, Pykara Waterfalls & Boat House, return journey."}
      ]'::jsonb
    ) on conflict (trip_id) do nothing;

    insert into public.accommodations (trip_id, hotel_name, address, room_details, check_in_time, check_out_time, included_in_price) values (
      v_trip_id, 'Nilgiri Mist Valley Resort', 'Charring Cross Road, Ooty, Tamil Nadu',
      'Cozy Valley-View Twin/Triple Rooms with room heater option, hot water, bonfire lawn, and buffet breakfast.',
      '12:00 PM', '10:00 AM', true
    ) on conflict (trip_id) do nothing;

    insert into public.safety_info (trip_id, emergency_contact, organizer_contact, driver_contact, hotel_contact, pickup_drop_info, guidelines) values (
      v_trip_id, '112 / Nilgiris Control Room: 1077', '+91 98765 43212', '+91 98450 33445', '+91 423 244 7788',
      'Overnight departure from Bengaluru via Mysuru-Bandipur; Coimbatore pickup available on Day 1 morning.',
      'Carry warm jackets, motion-sickness tablets for hairpin bends, comfortable trekking shoes, and valid ID proof. Avoid plastic waste in eco-zones.'
    ) on conflict (trip_id) do nothing;

    insert into public.travel_groups (trip_id, group_name, destination_id, trip_dates, capacity, status, members) values (
      v_trip_id, 'Nilgiri Mist Travellers', v_ooty_id, '2027-02-05 to 2027-02-07', 22, 'Booking Open', '{}'::jsonb
    ) on conflict (trip_id) do nothing;
  end if;

  -- 4. COORG
  select id into v_coorg_id from public.destinations where lower(name) = 'coorg' limit 1;
  if v_coorg_id is null then
    insert into public.destinations (name, location, country, description, category, best_time, images, status)
    values (
      'Coorg',
      'Kodagu, Karnataka',
      'India',
      'Lush coffee plantations, roaring waterfalls, golden monasteries, misty peaks, and authentic Kodava hospitality in the Scotland of India.',
      'Nature',
      'October – March',
      '[
        "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80"
      ]'::jsonb,
      'published'
    )
    returning id into v_coorg_id;
  end if;

  select id into v_trip_id from public.trips where destination_id = v_coorg_id and lower(title) = 'coorg coffee estate & waterfalls trek' limit 1;
  if v_trip_id is null then
    insert into public.trips (
      destination_id, title, description, start_date, end_date, duration,
      base_price, total_seats, available_seats, pickup_location, drop_location,
      images, transport_options, status
    ) values (
      v_coorg_id,
      'Coorg Coffee Estate & Waterfalls Trek',
      'Unwind amidst emerald coffee estates in Madikeri & Kushalnagar. Visit Abbey Falls, Mandalpatti sunrise ridge, Dubare Elephant Camp, and Namdroling Golden Temple.',
      '2027-02-12', '2027-02-14', '3 Days / 2 Nights',
      5799, 20, 14, 'Bengaluru / Mysuru', 'Bengaluru / Mysuru',
      '["https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=80"]'::jsonb,
      '{"bus":{"enabled":true,"acType":"AC Pushback Traveller","vehicleDetails":"20-Seater Luxury Tempo Traveller","pickupLocation":"Majestic / RR Nagar, Bengaluru","departureTime":"10:30 PM","price":1000,"availableSeats":10},"car":{"enabled":true,"vehicleType":"AC SUV / XUV","seatingCapacity":6,"pickupLocation":"Bengaluru / Mysuru Junction","departureTime":"05:30 AM","price":2300,"availableSeats":4}}'::jsonb,
      'Booking Open'
    ) returning id into v_trip_id;

    insert into public.itineraries (trip_id, days) values (
      v_trip_id,
      '[
        {"dayNumber":1,"title":"Abbey Falls & Raja''s Seat Sunset","activities":"Morning arrival at coffee-estate homestay, fresh Kodava breakfast, Abbey Falls walk, Omkareshwara Temple, Madikeri Fort, and Raja''s Seat golden sunset."},
        {"dayNumber":2,"title":"Mandalpatti Jeep Ride & Estate Trail","activities":"Early-morning 4x4 jeep excursion to Mandalpatti viewpoint, guided coffee & spice plantation walk, campfire, and group storytelling night."},
        {"dayNumber":3,"title":"Dubare Camp & Golden Temple","activities":"Visit Dubare Elephant Camp by the Kaveri river, Namdroling Monastery (Golden Temple) in Bylakuppe, local coffee shopping, and return drive."}
      ]'::jsonb
    ) on conflict (trip_id) do nothing;

    insert into public.accommodations (trip_id, hotel_name, address, room_details, check_in_time, check_out_time, included_in_price) values (
      v_trip_id, 'Kodagu Estate Retreat & Homestay', 'Stuart Hill Road, Madikeri, Coorg',
      'Estate-view Cottage Twin/Triple Sharing Rooms surrounded by coffee shrubs, evening bonfire, Wi-Fi, and homemade breakfast.',
      '12:00 PM', '10:00 AM', true
    ) on conflict (trip_id) do nothing;

    insert into public.safety_info (trip_id, emergency_contact, organizer_contact, driver_contact, hotel_contact, pickup_drop_info, guidelines) values (
      v_trip_id, '112 / Kodagu Police: 08272-228330', '+91 98765 43213', '+91 98450 44556', '+91 8272 225 600',
      'Group pickup from Bengaluru (Majestic, Silk Board, Kengeri) and Mysuru Columbia Asia Circle.',
      'Wear grip-friendly shoes for waterfall trails, bring a light rain jacket, insect repellent, and power bank. Do not litter inside coffee estates.'
    ) on conflict (trip_id) do nothing;

    insert into public.travel_groups (trip_id, group_name, destination_id, trip_dates, capacity, status, members) values (
      v_trip_id, 'Coorg Coffee & Mist Crew', v_coorg_id, '2027-02-12 to 2027-02-14', 20, 'Booking Open', '{}'::jsonb
    ) on conflict (trip_id) do nothing;
  end if;

  -- 5. JAIPUR
  select id into v_jaipur_id from public.destinations where lower(name) = 'jaipur' limit 1;
  if v_jaipur_id is null then
    insert into public.destinations (name, location, country, description, category, best_time, images, status)
    values (
      'Jaipur',
      'Pink City, Rajasthan',
      'India',
      'Majestic Rajputana forts, rose-pink palaces, bustling spice bazaars, sunset ramparts at Nahargarh, and rich royal Rajasthani culture.',
      'Heritage',
      'October – March',
      '[
        "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1000&q=80"
      ]'::jsonb,
      'published'
    )
    returning id into v_jaipur_id;
  end if;

  select id into v_trip_id from public.trips where destination_id = v_jaipur_id and lower(title) = 'royal jaipur heritage group tour' limit 1;
  if v_trip_id is null then
    insert into public.trips (
      destination_id, title, description, start_date, end_date, duration,
      base_price, total_seats, available_seats, pickup_location, drop_location,
      images, transport_options, status
    ) values (
      v_jaipur_id,
      'Royal Jaipur Heritage Group Tour',
      'Walk through centuries of royal history across Amer Fort, Hawa Mahal, City Palace, Jantar Mantar, Jal Mahal, and Nahargarh sunset viewpoint with a friendly group and heritage guide.',
      '2027-02-19', '2027-02-22', '4 Days / 3 Nights',
      8499, 25, 19, 'Delhi / Jaipur Airport & Junction', 'Delhi / Jaipur Airport & Junction',
      '["https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1000&q=80"]'::jsonb,
      '{"bus":{"enabled":true,"acType":"AC Volvo Highway Coach","vehicleDetails":"Volvo B11R Luxury Coach","pickupLocation":"Dhaula Kuan / Gurugram, Delhi NCR","departureTime":"06:00 AM","price":1500,"availableSeats":15},"car":{"enabled":true,"vehicleType":"AC SUV / Crysta","seatingCapacity":6,"pickupLocation":"Jaipur Airport / Railway Station","departureTime":"09:00 AM","price":2900,"availableSeats":4}}'::jsonb,
      'Booking Open'
    ) returning id into v_trip_id;

    insert into public.itineraries (trip_id, days) values (
      v_trip_id,
      '[
        {"dayNumber":1,"title":"Pink City Landmarks & Bazaar Walk","activities":"Arrival & heritage haveli check-in, Hawa Mahal facade photo walk, Jantar Mantar observatory, City Palace courtyard tour, and Johari Bazaar street food evening."},
        {"dayNumber":2,"title":"Amer Fort, Jal Mahal & Nahargarh","activities":"Morning ascent to Amer Fort & Sheesh Mahal, Panna Meena ka Kund stepwell, Jal Mahal lake stop, and golden-hour panorama at Nahargarh Fort."},
        {"dayNumber":3,"title":"Jaigarh Fort & Rajasthani Culture","activities":"Jaigarh Fort ramparts & Jaivana cannon, Patrika Gate colorful arches, block-printing workshop option, and Chokhi Dhani cultural dinner."},
        {"dayNumber":4,"title":"Albert Hall & Departure","activities":"Morning visit to Albert Hall Museum & Bapu Bazaar souvenir shopping, hotel checkout, and group return drop."}
      ]'::jsonb
    ) on conflict (trip_id) do nothing;

    insert into public.accommodations (trip_id, hotel_name, address, room_details, check_in_time, check_out_time, included_in_price) values (
      v_trip_id, 'Rathore Haveli Heritage Hotel', 'Bani Park, Jaipur, Rajasthan',
      'Traditional Rajasthani AC Twin/Triple Rooms with rooftop fort-view cafe, Wi-Fi, swimming pool, and breakfast buffet.',
      '12:00 PM', '11:00 AM', true
    ) on conflict (trip_id) do nothing;

    insert into public.safety_info (trip_id, emergency_contact, organizer_contact, driver_contact, hotel_contact, pickup_drop_info, guidelines) values (
      v_trip_id, '112 / Rajasthan Tourist Helpline: 1800-103-3500', '+91 98765 43214', '+91 98450 55667', '+91 141 220 4567',
      'Shared highway coach from Delhi NCR or direct meet-up at Jaipur Airport (JAI) & Jaipur Junction.',
      'Wear breathable fabrics, sun hat, and sturdy walking shoes for fort climbs. Carry cash/UPI for bazaar shopping and modest attire for temple visits.'
    ) on conflict (trip_id) do nothing;

    insert into public.travel_groups (trip_id, group_name, destination_id, trip_dates, capacity, status, members) values (
      v_trip_id, 'Royal Jaipur Explorers', v_jaipur_id, '2027-02-19 to 2027-02-22', 25, 'Booking Open', '{}'::jsonb
    ) on conflict (trip_id) do nothing;
  end if;
end $$;
