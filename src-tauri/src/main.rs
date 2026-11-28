#![cfg_attr(all(target_os = "windows", not(debug_assertions)), windows_subsystem = "windows")]

use tauri_plugin_sql::{Migration, MigrationKind};

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::default()
            .add_migrations("sqlite:trainer.db", vec![Migration {
                version: 1,
                description: "learner and attempt history",
                sql: include_str!("../migrations/001.sql"),
                kind: MigrationKind::Up,
            }])
            .build())
        .run(tauri::generate_context!())
        .expect("failed to start French Fluency Trainer");
}
