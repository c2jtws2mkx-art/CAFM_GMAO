// seeds/001_initial_data.js
const bcrypt = require('bcrypt');

exports.seed = async function (knex) {
  // Clean tables in reverse FK order
  await knex('work_order_materials').del();
  await knex('work_order_photos').del();
  await knex('work_orders').del();
  await knex('inventory_movements').del();
  await knex('inventory_items').del();
  await knex('cleaning_tasks').del();
  await knex('cleaning_schedules').del();
  await knex('standard_procedures').del();
  await knex('assets').del();
  await knex('properties').del();
  await knex('users').del();

  // ---------------------------
  // USERS
  // ---------------------------
  const passwordHash = await bcrypt.hash('admin123', 10);
  const techHash = await bcrypt.hash('tech123', 10);

  const users = [
    {
      id: '11111111-0000-0000-0000-000000000001',
      email: 'admin@cafm.com',
      first_name: 'Admin',
      last_name: 'CAFM',
      password_hash: passwordHash,
      role: 'admin',
      is_active: true,
      phone_number: '+34 600 000 001',
    },
    {
      id: '11111111-0000-0000-0000-000000000002',
      email: 'manager@cafm.com',
      first_name: 'Laura',
      last_name: 'García',
      password_hash: passwordHash,
      role: 'facility_manager',
      is_active: true,
      phone_number: '+34 600 000 002',
    },
    {
      id: '11111111-0000-0000-0000-000000000003',
      email: 'juan@cafm.com',
      first_name: 'Juan',
      last_name: 'Martínez',
      password_hash: techHash,
      role: 'technician',
      is_active: true,
      phone_number: '+34 600 000 003',
    },
    {
      id: '11111111-0000-0000-0000-000000000004',
      email: 'maria@cafm.com',
      first_name: 'María',
      last_name: 'López',
      password_hash: techHash,
      role: 'cleaner',
      is_active: true,
      phone_number: '+34 600 000 004',
    },
  ];
  await knex('users').insert(users);

  // ---------------------------
  // PROPERTIES
  // ---------------------------
  const properties = [
    {
      id: '22222222-0000-0000-0000-000000000001',
      name: 'Villa Casa Azul',
      address: 'Calle del Mar, 12',
      city: 'Marbella',
      country: 'Spain',
      status: 'active',
      description: 'Villa de lujo con piscina y jardín. 5 habitaciones, vistas al mar.',
      bedrooms: 5,
      bathrooms: 4,
      surface_m2: 450.00,
    },
    {
      id: '22222222-0000-0000-0000-000000000002',
      name: 'Piso Sol Dorado',
      address: 'Avenida Principal, 45',
      city: 'Málaga',
      country: 'Spain',
      status: 'active',
      description: 'Piso turístico en el centro. 3 habitaciones, terraza.',
      bedrooms: 3,
      bathrooms: 2,
      surface_m2: 120.00,
    },
  ];
  await knex('properties').insert(properties);

  // ---------------------------
  // ASSETS
  // ---------------------------
  const assets = [
    // Casa Azul - nivel 1
    {
      id: '33333333-0000-0000-0000-000000000001',
      property_id: '22222222-0000-0000-0000-000000000001',
      parent_asset_id: null,
      name: 'Piscina',
      asset_type: 'pool',
      status: 'active',
      criticality: 'high',
      location_description: 'Exterior, zona trasera',
    },
    {
      id: '33333333-0000-0000-0000-000000000002',
      property_id: '22222222-0000-0000-0000-000000000001',
      parent_asset_id: null,
      name: 'Aerotermia',
      asset_type: 'hvac',
      brand: 'Mitsubishi',
      model: 'Zubadan PGA-M140VD',
      status: 'active',
      criticality: 'critical',
      location_description: 'Zona técnica, exterior',
      next_maintenance_date: '2026-04-01',
    },
    {
      id: '33333333-0000-0000-0000-000000000003',
      property_id: '22222222-0000-0000-0000-000000000001',
      parent_asset_id: null,
      name: 'Cuadro Eléctrico Principal',
      asset_type: 'electrical',
      status: 'active',
      criticality: 'critical',
      location_description: 'Zona técnica, interior',
    },
    // Piscina - nivel 2 (hijos)
    {
      id: '33333333-0000-0000-0000-000000000004',
      property_id: '22222222-0000-0000-0000-000000000001',
      parent_asset_id: '33333333-0000-0000-0000-000000000001',
      name: 'Bomba de Circulación',
      asset_type: 'pump',
      brand: 'Hayward',
      model: 'MaxFlo VS',
      status: 'active',
      criticality: 'high',
    },
    {
      id: '33333333-0000-0000-0000-000000000005',
      property_id: '22222222-0000-0000-0000-000000000001',
      parent_asset_id: '33333333-0000-0000-0000-000000000001',
      name: 'Sistema de Cloración',
      asset_type: 'chemical',
      status: 'active',
      criticality: 'medium',
    },
    // Sol Dorado
    {
      id: '33333333-0000-0000-0000-000000000006',
      property_id: '22222222-0000-0000-0000-000000000002',
      parent_asset_id: null,
      name: 'Aire Acondicionado Salón',
      asset_type: 'hvac',
      brand: 'Daikin',
      model: 'FTXB25C',
      status: 'active',
      criticality: 'medium',
    },
  ];
  await knex('assets').insert(assets);

  // ---------------------------
  // WORK ORDERS
  // ---------------------------
  const now = new Date();
  const yesterday = new Date(now - 86400000);
  const twoDaysAgo = new Date(now - 2 * 86400000);

  const workOrders = [
    {
      id: '44444444-0000-0000-0000-000000000001',
      property_id: '22222222-0000-0000-0000-000000000001',
      asset_id: '33333333-0000-0000-0000-000000000004',
      title: 'Ruido extraño en bomba de piscina',
      description: 'La bomba hace un ruido metálico inusual. Posible desgaste en rodamientos.',
      work_type: 'corrective',
      priority: 'high',
      status: 'in_progress',
      assigned_to_user_id: '11111111-0000-0000-0000-000000000003',
      reported_by_user_id: '11111111-0000-0000-0000-000000000002',
      estimated_duration_minutes: 120,
      started_at: yesterday,
    },
    {
      id: '44444444-0000-0000-0000-000000000002',
      property_id: '22222222-0000-0000-0000-000000000001',
      asset_id: '33333333-0000-0000-0000-000000000002',
      title: 'Revisión trimestral aerotermia',
      description: 'Mantenimiento preventivo trimestral: limpiar filtros, revisar refrigerante, comprobar presiones.',
      work_type: 'preventive',
      priority: 'medium',
      status: 'open',
      reported_by_user_id: '11111111-0000-0000-0000-000000000001',
      estimated_duration_minutes: 90,
    },
    {
      id: '44444444-0000-0000-0000-000000000003',
      property_id: '22222222-0000-0000-0000-000000000002',
      asset_id: null,
      title: 'Fuga de agua en baño principal',
      description: 'El grifo del baño principal tiene una fuga. Requiere cambio de junta.',
      work_type: 'corrective',
      priority: 'critical',
      status: 'assigned',
      assigned_to_user_id: '11111111-0000-0000-0000-000000000003',
      reported_by_user_id: '11111111-0000-0000-0000-000000000002',
      estimated_duration_minutes: 60,
    },
    {
      id: '44444444-0000-0000-0000-000000000004',
      property_id: '22222222-0000-0000-0000-000000000001',
      asset_id: null,
      title: 'Limpieza post checkout',
      description: 'Limpieza completa tras estancia de 7 días. Cambio de sábanas y toallas.',
      work_type: 'cleaning',
      priority: 'high',
      status: 'completed',
      assigned_to_user_id: '11111111-0000-0000-0000-000000000004',
      reported_by_user_id: '11111111-0000-0000-0000-000000000002',
      estimated_duration_minutes: 180,
      actual_duration_minutes: 195,
      started_at: twoDaysAgo,
      completed_at: yesterday,
      rating: 4,
      resolution_notes: 'Limpieza completada satisfactoriamente. Se encontró daño menor en espejo del baño 2.',
    },
    {
      id: '44444444-0000-0000-0000-000000000005',
      property_id: '22222222-0000-0000-0000-000000000001',
      asset_id: '33333333-0000-0000-0000-000000000003',
      title: 'Revisión cuadro eléctrico anual',
      description: 'Inspección anual del cuadro eléctrico principal. Verificar diferenciales y magnetotérmicos.',
      work_type: 'preventive',
      priority: 'medium',
      status: 'open',
      reported_by_user_id: '11111111-0000-0000-0000-000000000001',
      estimated_duration_minutes: 60,
    },
  ];
  await knex('work_orders').insert(workOrders);

  // ---------------------------
  // INVENTORY
  // ---------------------------
  const inventoryItems = [
    {
      id: '55555555-0000-0000-0000-000000000001',
      property_id: '22222222-0000-0000-0000-000000000001',
      name: 'Cloro granulado',
      category: 'pool',
      current_quantity: 8,
      minimum_quantity: 5,
      unit: 'kg',
      unit_cost: 4.50,
    },
    {
      id: '55555555-0000-0000-0000-000000000002',
      property_id: '22222222-0000-0000-0000-000000000001',
      name: 'Juntas de grifería surtido',
      category: 'plumbing',
      current_quantity: 2,
      minimum_quantity: 5,
      unit: 'kit',
      unit_cost: 12.00,
    },
    {
      id: '55555555-0000-0000-0000-000000000003',
      property_id: '22222222-0000-0000-0000-000000000001',
      name: 'Filtro aerotermia',
      category: 'hvac',
      current_quantity: 3,
      minimum_quantity: 2,
      unit: 'unit',
      unit_cost: 35.00,
    },
  ];
  await knex('inventory_items').insert(inventoryItems);

  console.log('✅ Seeds ejecutados correctamente');
  console.log('📧 Admin: admin@cafm.com / admin123');
  console.log('📧 Manager: manager@cafm.com / admin123');
  console.log('📧 Técnico: juan@cafm.com / tech123');
  console.log('📧 Limpieza: maria@cafm.com / tech123');
};
