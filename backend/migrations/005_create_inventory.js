// migrations/005_create_inventory.js
exports.up = function (knex) {
  return knex.schema
    .createTable('inventory_items', (t) => {
      t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
      t.string('property_id', 36).notNullable().references('id').inTable('properties').onDelete('CASCADE');
      t.string('name', 255).notNullable();
      t.string('category', 100);
      t.string('sku', 100);
      t.integer('current_quantity').defaultTo(0);
      t.integer('minimum_quantity').defaultTo(0);
      t.string('unit', 50).defaultTo('unit');
      t.decimal('unit_cost', 10, 2);
      t.string('supplier', 255);
      t.string('location', 255);
      t.timestamps(true, true);
      t.index(['property_id', 'category']);
    })
    .createTable('inventory_movements', (t) => {
      t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
      t.string('item_id', 36).notNullable().references('id').inTable('inventory_items').onDelete('CASCADE');
      t.string('work_order_id', 36).nullable().references('id').inTable('work_orders').onDelete('SET NULL');
      t.enum('movement_type', ['in', 'out', 'adjustment']).notNullable();
      t.integer('quantity').notNullable();
      t.string('notes', 500);
      t.string('created_by_user_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
      t.timestamp('created_at').defaultTo(knex.fn.now());
      t.index('item_id');
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists('inventory_movements')
    .dropTableIfExists('inventory_items');
};
