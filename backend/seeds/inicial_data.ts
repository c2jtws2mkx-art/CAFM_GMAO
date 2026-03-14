// src/database/seeds/initial-data.ts
import { DataSource } from 'typeorm';
import { Property } from '../../assets/entities/property.entity';
import { Asset } from '../../assets/entities/asset.entity';
import { User, UserRole } from '../../users/entities/user.entity';
import * as bcrypt from 'bcrypt';

export const runSeed = async (dataSource: DataSource) => {
    const propertyRepository = dataSource.getRepository(Property);
    const assetRepository = dataSource.getRepository(Asset);
    const userRepository = dataSource.getRepository(User);

    // 1. Crear Usuario Técnico (Tú)
    const hashedSharedPassword = await bcrypt.hash('Quique2026!', 10);
    const adminUser = userRepository.create({
        email: 'quique@gabisanpa.com',
        first_name: 'Quique',
        last_name: 'Admin',
        password_hash: hashedSharedPassword,
        role: UserRole.ADMIN, //
    });
    await userRepository.save(adminUser);

    // 2. Crear la Villa de Lujo
    const villaManuela = propertyRepository.create({
        name: 'Manuela Sea Villa',
        address: 'Calle Sotavento 1',
        city: 'Chiclana de la Frontera',
        status: 'active'
    });
    await propertyRepository.save(villaManuela);

    // 3. Crear Árbol de Activos Técnicos
    const assetsData = [
        {
            name: 'Inversor Solar Huawei Sun2000',
            asset_type: 'Energía',
            criticality: 'high',
            location_description: 'Cuarto técnico exterior',
            property: villaManuela
        },
        {
            name: 'Aerotermia Daikin Altherma 3',
            asset_type: 'Climatización',
            criticality: 'critical',
            location_description: 'Azotea técnica',
            property: villaManuela
        },
        {
            name: 'Bomba Calor Piscina Infinita',
            asset_type: 'Agua/Ocio',
            criticality: 'medium',
            location_description: 'Arqueta zona jardín sur',
            property: villaManuela
        },
        {
            name: 'Cargador EV Wallbox Pulsar Plus',
            asset_type: 'Movilidad',
            criticality: 'medium',
            location_description: 'Garaje principal',
            property: villaManuela
        }
    ];

    for (const item of assetsData) {
        const asset = assetRepository.create(item);
        await assetRepository.save(asset);
    }

    console.log('✅ Datos de prueba (Seed) insertados correctamente.');
};