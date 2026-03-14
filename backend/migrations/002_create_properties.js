// migrations/002_create_properties.js
exports.up = function (knex) {
  return knex.schema.createTable('properties', (t) => {
    t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
    t.string('name', 255).notNullable();
    t.string('address', 255);
    t.string('city', 100);
    t.string('country', 100).defaultTo('Spain');
    t.decimal('latitude', 10, 8);
    t.decimal('longitude', 11, 8);
    t.enum('status', ['active', 'inactive']).defaultTo('active');
    t.text('description');
    t.integer('bedrooms').defaultTo(0);
    t.integer('bathrooms').defaultTo(0);
    t.decimal('surface_m2', 8, 2);
    t.string('image_url', 500);
    t.timestamps(true, true);
    t.index('status');
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('properties');
};
