// migrations/004_create_work_orders.js
exports.up = function (knex) {
  return knex.schema
    .createTable('work_orders', (t) => {
      t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
      t.string('property_id', 36).notNullable().references('id').inTable('properties').onDelete('CASCADE');
      t.string('asset_id', 36).nullable().references('id').inTable('assets').onDelete('SET NULL');
      t.string('title', 255).notNullable();
      t.text('description');
      t.enum('work_type', ['corrective', 'preventive', 'cleaning', 'inspection']).defaultTo('corrective');
      t.enum('priority', ['critical', 'high', 'medium', 'low']).defaultTo('medium');
      t.enum('status', ['open', 'assigned', 'in_progress', 'completed', 'closed', 'cancelled']).defaultTo('open');
      t.string('assigned_to_user_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
      t.string('reported_by_user_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
      t.integer('estimated_duration_minutes');
      t.integer('actual_duration_minutes');
      t.timestamp('started_at').nullable();
      t.timestamp('completed_at').nullable();
      t.timestamp('closed_at').nullable();
      t.integer('rating').checkBetween([1, 5]);
      t.text('resolution_notes');
      t.text('close_notes');
      t.timestamps(true, true);
      t.index(['property_id', 'status']);
      t.index(['assigned_to_user_id', 'status']);
      t.index('priority');
      t.index('work_type');
    })
    .createTable('work_order_photos', (t) => {
      t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
      t.string('work_order_id', 36).notNullable().references('id').inTable('work_orders').onDelete('CASCADE');
      t.enum('photo_type', ['issue', 'progress', 'completion']).notNullable();
      t.string('photo_url', 500).notNullable();
      t.string('filename', 255);
      t.string('uploaded_by_user_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
      t.timestamp('created_at').defaultTo(knex.fn.now());
      t.index('work_order_id');
    })
    .createTable('work_order_materials', (t) => {
      t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
      t.string('work_order_id', 36).notNullable().references('id').inTable('work_orders').onDelete('CASCADE');
      t.string('name', 255).notNullable();
      t.decimal('quantity', 8, 2).defaultTo(1);
      t.string('unit', 50).defaultTo('unit');
      t.decimal('unit_cost', 10, 2);
      t.timestamp('created_at').defaultTo(knex.fn.now());
      t.index('work_order_id');
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists('work_order_materials')
    .dropTableIfExists('work_order_photos')
    .dropTableIfExists('work_orders');
};
