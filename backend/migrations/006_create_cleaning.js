// migrations/006_create_cleaning.js
exports.up = function (knex) {
  return knex.schema
    .createTable('cleaning_schedules', (t) => {
      t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
      t.string('property_id', 36).notNullable().references('id').inTable('properties').onDelete('CASCADE');
      t.date('scheduled_date').notNullable();
      t.enum('shift_type', ['pre_checkin', 'post_checkout', 'maintenance']).notNullable();
      t.enum('status', ['scheduled', 'in_progress', 'completed', 'cancelled']).defaultTo('scheduled');
      t.string('supervisor_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
      t.integer('quality_score').checkBetween([1, 10]);
      t.text('notes');
      t.timestamp('started_at').nullable();
      t.timestamp('completed_at').nullable();
      t.timestamps(true, true);
      t.index(['property_id', 'scheduled_date']);
    })
    .createTable('cleaning_tasks', (t) => {
      t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
      t.string('schedule_id', 36).notNullable().references('id').inTable('cleaning_schedules').onDelete('CASCADE');
      t.string('task_name', 255).notNullable();
      t.string('assigned_to_user_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
      t.enum('status', ['pending', 'in_progress', 'completed', 'skipped']).defaultTo('pending');
      t.integer('estimated_minutes');
      t.integer('actual_minutes');
      t.text('notes');
      t.timestamp('created_at').defaultTo(knex.fn.now());
      t.index('schedule_id');
    })
    .createTable('standard_procedures', (t) => {
      t.string('id', 36).primary().defaultTo(knex.raw('(UUID())'));
      t.string('asset_type', 100).notNullable();
      t.string('title', 255).notNullable();
      t.text('description');
      t.json('steps');
      t.integer('estimated_time_minutes');
      t.text('safety_notes');
      t.enum('frequency', ['daily', 'weekly', 'monthly', 'quarterly', 'biannual', 'annual']).nullable();
      t.timestamps(true, true);
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists('standard_procedures')
    .dropTableIfExists('cleaning_tasks')
    .dropTableIfExists('cleaning_schedules');
};
