// migrations/001_create_users.js
exports.up = function (knex) {
  return knex.schema.createTable('users', (t) => {
    t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
    t.string('email', 255).notNullable().unique();
    t.string('first_name', 100);
    t.string('last_name', 100);
    t.string('password_hash', 255).notNullable();
    t.enum('role', ['admin', 'facility_manager', 'technician', 'cleaner', 'guest'])
      .defaultTo('technician');
    t.boolean('is_active').defaultTo(true);
    t.string('phone_number', 20);
    t.string('avatar_url', 500);
    t.string('refresh_token_hash', 255).nullable();
    t.timestamps(true, true);
    t.index('email');
    t.index(['role', 'is_active']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('users');
};
