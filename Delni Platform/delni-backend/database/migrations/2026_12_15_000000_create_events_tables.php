<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Promotions and events sent by organisers (exhibitions, festivals, concerts, the zoo, museums…).
 * An organiser sends a request through an open form (no account); the admin approves it with a discount for Delni
 * users, or rejects it with a reason. An event may sell tickets, paid in cash at the entrance; the venue confirms
 * entry with the ticket code through the event's private check-in link (checkin_code).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('events')) {
            Schema::create('events', function (Blueprint $table) {
                $table->string('event_id', 50)->primary();
                $table->string('title', 200);
                $table->string('event_type', 50);
                $table->text('description');
                $table->string('city', 100);
                $table->string('venue_name', 200);
                $table->string('address', 300)->nullable();
                $table->string('google_maps_url', 500)->nullable();
                $table->date('start_date');
                $table->date('end_date');
                // Daily hours of a venue (zoo, museum) or the time of a concert; HH:MM
                $table->string('opening_time', 5)->nullable();
                $table->string('closing_time', 5)->nullable();
                $table->string('closed_day', 20)->nullable();
                $table->string('cover_image', 500);
                $table->string('image_2', 500)->nullable();
                $table->string('image_3', 500)->nullable();
                $table->string('image_4', 500)->nullable();
                // The organiser (from the request form)
                $table->string('organizer_name', 200);
                $table->string('organizer_type', 50);
                $table->string('contact_person', 150);
                $table->string('contact_phone', 20);
                $table->string('contact_email', 150)->nullable();
                $table->string('license_number', 100)->nullable();
                // The platform's return: a discount for Delni users (proposed by the organiser, set by the admin)
                $table->integer('proposed_discount');
                $table->integer('discount_percentage')->nullable();
                $table->boolean('sells_tickets')->default(false);
                $table->string('status', 30)->default('بانتظار المراجعة');
                $table->string('rejection_reason', 500)->nullable();
                $table->string('admin_notes', 500)->nullable();
                $table->boolean('show_on_home')->default(true);
                $table->string('checkin_code', 20)->nullable()->unique();
                $table->timestamp('created_at')->nullable();
                $table->timestamp('reviewed_at')->nullable();
                $table->index(['status', 'end_date']);
            });
        }

        if (!Schema::hasTable('event_ticket_types')) {
            Schema::create('event_ticket_types', function (Blueprint $table) {
                $table->id('ticket_type_id');
                $table->string('event_id', 50);
                $table->string('name', 100);
                $table->decimal('price', 10, 2);
                // How many of this ticket can be sold for one visit date
                $table->integer('capacity_per_day');
                $table->foreign('event_id')->references('event_id')->on('events');
            });
        }

        if (!Schema::hasTable('event_ticket_orders')) {
            Schema::create('event_ticket_orders', function (Blueprint $table) {
                // The order id is also the ticket code shown to the tourist
                $table->string('order_id', 50)->primary();
                $table->string('event_id', 50);
                $table->string('tourist_id', 50);
                $table->date('visit_date');
                $table->integer('tickets_count');
                $table->decimal('total_before_discount', 10, 2);
                $table->integer('discount_percentage');
                $table->decimal('total_price', 10, 2);
                $table->string('payment_status', 20)->default('unpaid');
                $table->string('order_status', 30)->default('مؤكدة');
                $table->timestamp('checked_in_at')->nullable();
                $table->timestamp('created_at')->nullable();
                $table->foreign('event_id')->references('event_id')->on('events');
                $table->index(['event_id', 'visit_date']);
                $table->index('tourist_id');
            });
        }

        if (!Schema::hasTable('event_ticket_order_items')) {
            Schema::create('event_ticket_order_items', function (Blueprint $table) {
                $table->string('order_id', 50);
                $table->unsignedBigInteger('ticket_type_id');
                $table->integer('quantity');
                $table->decimal('unit_price', 10, 2);
                $table->primary(['order_id', 'ticket_type_id']);
                $table->foreign('order_id')->references('order_id')->on('event_ticket_orders');
                $table->foreign('ticket_type_id')->references('ticket_type_id')->on('event_ticket_types');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('event_ticket_order_items');
        Schema::dropIfExists('event_ticket_orders');
        Schema::dropIfExists('event_ticket_types');
        Schema::dropIfExists('events');
    }
};
