// migrations/003_create_assets.js
exports.up = function (knex) {
  return knex.schema.createTable('assets', (t) => {
    t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
    t.string('property_id', 36).notNullable().references('id').inTable('properties').onDelete('CASCADE');
    t.string('parent_asset_id', 36).nullable().references('id').inTable('assets').onDelete('SET NULL');
    t.string('name', 255).notNullable();
    t.text('description');
    t.string('asset_type', 100);
    t.string('brand', 100);
    t.string('model', 255);
    t.string('serial_number', 255);
    t.string('location_description', 255);
    t.enum('status', ['active', 'maintenance', 'inactive']).defaultTo('active');
    t.enum('criticality', ['critical', 'high', 'medium', 'low']).defaultTo('medium');
    t.string('qr_code_url', 500);
    t.string('manual_url', 500);
    t.date('installation_date');
    t.date('warranty_expiry_date');
    t.date('last_maintenance_date');
    t.date('next_maintenance_date');
    t.decimal('purchase_cost', 10, 2);
    t.timestamps(true, true);
    t.index(['property_id', 'asset_type']);
    t.index('parent_asset_id');
    t.index('status');
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('assets');
};
