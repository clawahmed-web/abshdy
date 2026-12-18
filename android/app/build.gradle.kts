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
        versionCode = 121
        versionName = "120.1"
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
    implementation("com.google.ai.edge.litertlm:litertlm-android:0.18.0")
    testImplementation("junit:junit:4.13.2")
}
