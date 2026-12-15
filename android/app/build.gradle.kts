plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.abshdy.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.abshdy.app"
        minSdk = 26
        targetSdk = 36
        versionCode = 120
        versionName = "120.0"
        buildConfigField("boolean", "DIRECT_WEB_AVAILABLE", "false")
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    androidResources { noCompress += "litertlm" }
    buildFeatures { buildConfig = true }

    buildTypes {
        create("connected") {
            initWith(getByName("debug"))
            applicationIdSuffix = ".connected"
            versionNameSuffix = "-connected"
            matchingFallbacks += listOf("debug")
            buildConfigField("boolean", "DIRECT_WEB_AVAILABLE", "true")
        }
        release {
            isMinifyEnabled = false
        }
    }
}

kotlin {
    jvmToolchain(17)
}

dependencies {
    implementation("com.google.ai.edge.litertlm:litertlm-android:0.16.1")
    testImplementation("junit:junit:4.13.2")
}
