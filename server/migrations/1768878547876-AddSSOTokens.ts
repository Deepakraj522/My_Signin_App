import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSSOTokens1768878547876 implements MigrationInterface {
    name = 'AddSSOTokens1768878547876'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS \`sso_tokens\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`token\` varchar(255) NOT NULL,
                \`session_token\` varchar(255) NOT NULL,
                \`expires_at\` timestamp NOT NULL,
                \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (\`id\`),
                UNIQUE KEY \`IDX_sso_tokens_token\` (\`token\`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS \`sso_tokens\``);
    }
}
