-- ============================================================================
-- AI Receptionist - Example seed data
-- One auto detailing business so you have something to click on right away.
-- Run AFTER schema.sql.
-- ============================================================================

-- Use a fixed UUID so we can reference it for child rows.
do $$
declare
  shine_id uuid := '11111111-1111-1111-1111-111111111111';
begin

  insert into businesses (
    id, name, industry, receptionist_phone, human_transfer_phone, summary_email,
    business_hours, booking_rules, calendar_link, ai_greeting, ai_fallback_message
  )
  values (
    shine_id,
    'Shine Auto Detailing',
    'Auto Detailing',
    '+15125550100',     -- Twilio number routed to the AI receptionist
    '+15125550111',     -- Owner's mobile for live transfer
    'owner@shineautodetail.com',
    '{
      "mon": {"open":"08:00","close":"18:00"},
      "tue": {"open":"08:00","close":"18:00"},
      "wed": {"open":"08:00","close":"18:00"},
      "thu": {"open":"08:00","close":"18:00"},
      "fri": {"open":"08:00","close":"18:00"},
      "sat": {"open":"09:00","close":"15:00"},
      "sun": {"closed":true}
    }'::jsonb,
    E'Only book appointments during business hours.\nLeave at least 30 minutes between bookings.\nFull details and ceramic coatings require a deposit - tell the caller we will text a payment link.\nIf the caller wants same-day service, transfer to a human.',
    'https://calendly.com/shine-auto-detailing/booking',
    'Hi, thanks for calling Shine Auto Detailing! How can I help you today?',
    'I''m sorry, I didn''t quite catch that. Let me transfer you to one of our detailers.'
  )
  on conflict (id) do nothing;

  -- Services
  insert into services (business_id, name, description, price_cents, duration_minutes)
  values
    (shine_id, 'Express Wash',           'Exterior hand wash, tire shine, quick interior wipe-down', 4500,  30),
    (shine_id, 'Interior Detail',        'Full vacuum, shampoo, leather conditioning, window cleaning', 14900, 120),
    (shine_id, 'Exterior Detail',        'Hand wash, clay bar, hand wax, tire dressing', 17900, 150),
    (shine_id, 'Full Detail',            'Interior + exterior detail, engine bay cleaning', 29900, 240),
    (shine_id, 'Ceramic Coating (1yr)',  'Single-layer ceramic coating with 1-year warranty', 59900, 360);

  -- FAQs
  insert into faqs (business_id, question, answer)
  values
    (shine_id, 'Do you come to me?',
       'Yes, we are a fully mobile detailing service. We need access to water and a power outlet within 100 feet of the vehicle.'),
    (shine_id, 'How long does a full detail take?',
       'A full detail usually takes 4 hours. Heavily soiled vehicles can take longer.'),
    (shine_id, 'What payment methods do you accept?',
       'We accept all major credit cards, Apple Pay, Google Pay, Venmo, and Zelle.'),
    (shine_id, 'Do you detail boats or RVs?',
       'Yes! Boats and RVs are billed by length. We will text you a quote after a few quick questions.'),
    (shine_id, 'What is your cancellation policy?',
       'You can reschedule or cancel up to 24 hours before your appointment with no fee.');

end $$;
