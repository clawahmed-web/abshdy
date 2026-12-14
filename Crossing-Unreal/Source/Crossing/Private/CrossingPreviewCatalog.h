// Generated from Design/SceneLayouts.json; prototype geometry, not authored assets.
#pragma once
#include "CoreMinimal.h"
namespace CrossingPreviewCatalog {
struct FPart {FVector Position; FVector Size; const TCHAR* Surface; bool bSphere; bool bSolid;};
struct FLocation {const TCHAR* Id; const TCHAR* Region; FVector Start; const FPart* Parts; int32 Count;};
static const FPart Parts_Market[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(150,-300,105),FVector(180,120,210),TEXT("Wood"),false,true},
 {FVector(150,-300,235),FVector(200,150,18),TEXT("ClothRed"),false,true},
 {FVector(150,300,105),FVector(180,120,210),TEXT("Wood"),false,true},
 {FVector(150,300,235),FVector(200,150,18),TEXT("ClothBlue"),false,true},
 {FVector(360,-300,105),FVector(180,120,210),TEXT("Wood"),false,true},
 {FVector(360,-300,235),FVector(200,150,18),TEXT("ClothRed"),false,true},
 {FVector(150,-300,40),FVector(80,80,80),TEXT("Wood"),false,true}
};
static const FPart Parts_CityGate[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(120,-260,165),FVector(100,100,330),TEXT("Stone"),false,true},
 {FVector(120,260,165),FVector(100,100,330),TEXT("Stone"),false,true},
 {FVector(120,0,325),FVector(100,620,50),TEXT("Gold"),false,true},
 {FVector(150,-300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(150,300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(360,-300,120),FVector(60,220,240),TEXT("Stone"),false,true}
};
static const FPart Parts_OldHouse[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,27.5),FVector(200,110,55),TEXT("ClothBlue"),false,true},
 {FVector(150,300,42.5),FVector(150,90,85),TEXT("Wood"),false,true},
 {FVector(360,-300,105),FVector(55,180,210),TEXT("Wood"),false,true}
};
static const FPart Parts_MerchantHome[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,40),FVector(80,80,80),TEXT("Wood"),false,true},
 {FVector(150,300,42.5),FVector(150,90,85),TEXT("Wood"),false,true},
 {FVector(360,-300,105),FVector(55,180,210),TEXT("Wood"),false,true}
};
static const FPart Parts_GuardHome[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,27.5),FVector(200,110,55),TEXT("ClothBlue"),false,true},
 {FVector(150,300,25),FVector(130,45,50),TEXT("Wood"),false,true},
 {FVector(360,-300,95),FVector(65,100,190),TEXT("Wood"),false,true}
};
static const FPart Parts_ScholarHome[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,105),FVector(55,180,210),TEXT("Wood"),false,true},
 {FVector(150,300,105),FVector(55,180,210),TEXT("Wood"),false,true},
 {FVector(360,-300,42.5),FVector(140,70,85),TEXT("Wood"),false,true}
};
static const FPart Parts_ArtisanHome[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,50),FVector(160,85,100),TEXT("Wood"),false,true},
 {FVector(150,300,25),FVector(45,45,50),TEXT("Wood"),false,true},
 {FVector(360,-300,40),FVector(80,80,80),TEXT("Wood"),false,true}
};
static const FPart Parts_MediaPlatform[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(150,-300,20),FVector(240,200,40),TEXT("Stone"),false,true},
 {FVector(150,300,57.5),FVector(50,65,115),TEXT("Wood"),false,true},
 {FVector(360,-300,25),FVector(130,45,50),TEXT("Wood"),false,true}
};
static const FPart Parts_Square[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(150,-300,47.5),FVector(160,160,95),TEXT("Stone"),true,true},
 {FVector(150,300,130),FVector(120,120,260),TEXT("Leaf"),true,true},
 {FVector(360,-300,25),FVector(130,45,50),TEXT("Wood"),false,true}
};
static const FPart Parts_SpiceAlley[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(150,-300,105),FVector(180,120,210),TEXT("Wood"),false,true},
 {FVector(150,-300,235),FVector(200,150,18),TEXT("ClothRed"),false,true},
 {FVector(150,300,35),FVector(55,55,70),TEXT("Gold"),true,true},
 {FVector(360,-300,40),FVector(80,80,80),TEXT("Wood"),false,true}
};
static const FPart Parts_TextileMarket[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(150,-300,105),FVector(180,120,210),TEXT("Wood"),false,true},
 {FVector(150,-300,235),FVector(200,150,18),TEXT("ClothRed"),false,true},
 {FVector(150,300,82.5),FVector(55,160,165),TEXT("ClothRed"),false,true},
 {FVector(360,-300,82.5),FVector(55,160,165),TEXT("ClothRed"),false,true}
};
static const FPart Parts_Smithy[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,47.5),FVector(100,65,95),TEXT("Rock"),false,true},
 {FVector(150,300,50),FVector(160,85,100),TEXT("Wood"),false,true},
 {FVector(360,-300,40),FVector(80,80,80),TEXT("Wood"),false,true}
};
static const FPart Parts_Inn[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,27.5),FVector(200,110,55),TEXT("ClothBlue"),false,true},
 {FVector(150,300,42.5),FVector(150,90,85),TEXT("Wood"),false,true},
 {FVector(360,-300,25),FVector(130,45,50),TEXT("Wood"),false,true}
};
static const FPart Parts_CityLibrary[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,105),FVector(55,180,210),TEXT("Wood"),false,true},
 {FVector(150,300,105),FVector(55,180,210),TEXT("Wood"),false,true},
 {FVector(360,-300,42.5),FVector(140,70,85),TEXT("Wood"),false,true}
};
static const FPart Parts_GuardHall[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,95),FVector(65,100,190),TEXT("Wood"),false,true},
 {FVector(150,300,25),FVector(130,45,50),TEXT("Wood"),false,true},
 {FVector(360,-300,155),FVector(65,65,310),TEXT("Stone"),false,true}
};
static const FPart Parts_ClockTower[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(270,0,15),FVector(55,150,30),TEXT("Stone"),false,true},
 {FVector(325,0,30),FVector(55,150,60),TEXT("Stone"),false,true},
 {FVector(380,0,45),FVector(55,150,90),TEXT("Stone"),false,true},
 {FVector(435,0,60),FVector(55,150,120),TEXT("Stone"),false,true},
 {FVector(150,-300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(150,300,50),FVector(45,100,100),TEXT("Gold"),false,true},
 {FVector(360,-300,32.5),FVector(150,160,65),TEXT("Stone"),false,true}
};
static const FPart Parts_CanalBridge[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,55),FVector(220,20,110),TEXT("Stone"),false,true},
 {FVector(150,300,4),FVector(220,200,8),TEXT("ClothBlue"),false,false},
 {FVector(360,-300,55),FVector(220,20,110),TEXT("Stone"),false,true}
};
static const FPart Parts_Docks[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,15),FVector(210,110,30),TEXT("Wood"),false,true},
 {FVector(150,300,40),FVector(80,80,80),TEXT("Wood"),false,true},
 {FVector(360,-300,27.5),FVector(190,85,55),TEXT("Wood"),false,true}
};
static const FPart Parts_Palace[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(120,-260,165),FVector(100,100,330),TEXT("Stone"),false,true},
 {FVector(120,260,165),FVector(100,100,330),TEXT("Stone"),false,true},
 {FVector(120,0,325),FVector(100,620,50),TEXT("Gold"),false,true},
 {FVector(150,-300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(150,300,32.5),FVector(150,160,65),TEXT("Stone"),false,true},
 {FVector(360,-300,90),FVector(65,65,180),TEXT("Stone"),false,true}
};
static const FPart Parts_Garden[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Leaf"),false,true},
 {FVector(150,-300,130),FVector(120,120,260),TEXT("Leaf"),true,true},
 {FVector(150,300,47.5),FVector(160,160,95),TEXT("Stone"),true,true},
 {FVector(360,-300,20),FVector(160,100,40),TEXT("Leaf"),false,true}
};
static const FPart Parts_EastBalcony[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,55),FVector(220,20,110),TEXT("Stone"),false,true},
 {FVector(150,300,40),FVector(70,70,80),TEXT("Leaf"),false,true},
 {FVector(360,-300,25),FVector(130,45,50),TEXT("Wood"),false,true}
};
static const FPart Parts_WestBalcony[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,55),FVector(220,20,110),TEXT("Stone"),false,true},
 {FVector(150,300,90),FVector(65,65,180),TEXT("Stone"),false,true},
 {FVector(360,-300,25),FVector(130,45,50),TEXT("Wood"),false,true}
};
static const FPart Parts_RoyalBalcony[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,55),FVector(220,20,110),TEXT("Stone"),false,true},
 {FVector(150,300,40),FVector(70,70,80),TEXT("Leaf"),false,true},
 {FVector(360,-300,90),FVector(100,100,180),TEXT("Gold"),false,true}
};
static const FPart Parts_Throne[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,90),FVector(100,100,180),TEXT("Gold"),false,true},
 {FVector(150,300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(360,-300,2),FVector(210,140,4),TEXT("ClothRed"),false,false}
};
static const FPart Parts_RoyalSuite[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,27.5),FVector(200,110,55),TEXT("ClothBlue"),false,true},
 {FVector(150,300,42.5),FVector(140,70,85),TEXT("Wood"),false,true},
 {FVector(360,-300,40),FVector(70,70,80),TEXT("Leaf"),false,true}
};
static const FPart Parts_Banquet[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,42.5),FVector(240,100,85),TEXT("Wood"),false,true},
 {FVector(150,300,25),FVector(130,45,50),TEXT("Wood"),false,true},
 {FVector(360,-300,25),FVector(130,45,50),TEXT("Wood"),false,true}
};
static const FPart Parts_Council[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,42.5),FVector(240,100,85),TEXT("Wood"),false,true},
 {FVector(150,300,57.5),FVector(50,65,115),TEXT("Wood"),false,true},
 {FVector(360,-300,155),FVector(65,65,310),TEXT("Stone"),false,true}
};
static const FPart Parts_PalaceLibrary[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,105),FVector(55,180,210),TEXT("Wood"),false,true},
 {FVector(150,300,105),FVector(55,180,210),TEXT("Wood"),false,true},
 {FVector(360,-300,42.5),FVector(140,70,85),TEXT("Wood"),false,true}
};
static const FPart Parts_Kitchen[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,42.5),FVector(150,90,85),TEXT("Wood"),false,true},
 {FVector(150,300,35),FVector(55,55,70),TEXT("Gold"),true,true},
 {FVector(360,-300,60),FVector(100,100,120),TEXT("Stone"),false,true}
};
static const FPart Parts_MirrorHall[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,90),FVector(25,140,180),TEXT("ClothBlue"),false,true},
 {FVector(150,300,90),FVector(25,140,180),TEXT("ClothBlue"),false,true},
 {FVector(360,-300,155),FVector(65,65,310),TEXT("Stone"),false,true}
};
static const FPart Parts_Servants[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,27.5),FVector(200,110,55),TEXT("ClothBlue"),false,true},
 {FVector(150,300,95),FVector(65,100,190),TEXT("Wood"),false,true},
 {FVector(360,-300,25),FVector(130,45,50),TEXT("Wood"),false,true}
};
static const FPart Parts_Treasury[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,32.5),FVector(100,60,65),TEXT("Gold"),false,true},
 {FVector(150,300,32.5),FVector(100,60,65),TEXT("Gold"),false,true},
 {FVector(360,-300,155),FVector(65,65,310),TEXT("Stone"),false,true}
};
static const FPart Parts_Observatory[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(270,0,15),FVector(55,150,30),TEXT("Stone"),false,true},
 {FVector(325,0,30),FVector(55,150,60),TEXT("Stone"),false,true},
 {FVector(380,0,45),FVector(55,150,90),TEXT("Stone"),false,true},
 {FVector(435,0,60),FVector(55,150,120),TEXT("Stone"),false,true},
 {FVector(150,-300,65),FVector(110,45,130),TEXT("Gold"),false,true},
 {FVector(150,300,42.5),FVector(140,70,85),TEXT("Wood"),false,true},
 {FVector(360,-300,35),FVector(70,70,70),TEXT("Gold"),true,false}
};
static const FPart Parts_Desert[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Sand"),false,true},
 {FVector(150,-300,47.5),FVector(210,180,95),TEXT("Sand"),true,true},
 {FVector(150,300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(360,-300,47.5),FVector(210,180,95),TEXT("Sand"),true,true}
};
static const FPart Parts_Lake[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,4),FVector(220,200,8),TEXT("ClothBlue"),false,false},
 {FVector(150,300,15),FVector(210,110,30),TEXT("Wood"),false,true},
 {FVector(360,-300,65),FVector(70,70,130),TEXT("Leaf"),false,false}
};
static const FPart Parts_FishOasis[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Leaf"),false,true},
 {FVector(150,-300,4),FVector(220,200,8),TEXT("ClothBlue"),false,false},
 {FVector(150,300,130),FVector(120,120,260),TEXT("Leaf"),true,true},
 {FVector(360,-300,65),FVector(70,70,130),TEXT("Leaf"),false,false}
};
static const FPart Parts_Cave[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Rock"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Rock"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(150,300,82.5),FVector(55,55,165),TEXT("ClothBlue"),true,true},
 {FVector(360,-300,70),FVector(140,120,140),TEXT("Rock"),true,true}
};
static const FPart Parts_Dunes[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Sand"),false,true},
 {FVector(150,-300,47.5),FVector(210,180,95),TEXT("Sand"),true,true},
 {FVector(150,300,47.5),FVector(210,180,95),TEXT("Sand"),true,true},
 {FVector(360,-300,70),FVector(140,120,140),TEXT("Rock"),true,true}
};
static const FPart Parts_Caravan[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Sand"),false,true},
 {FVector(150,-300,85),FVector(200,170,170),TEXT("ClothRed"),false,true},
 {FVector(150,300,40),FVector(80,80,80),TEXT("Wood"),false,true},
 {FVector(360,-300,35),FVector(55,55,70),TEXT("Gold"),true,true}
};
static const FPart Parts_Temple[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(120,-260,165),FVector(100,100,330),TEXT("Stone"),false,true},
 {FVector(120,260,165),FVector(100,100,330),TEXT("Stone"),false,true},
 {FVector(120,0,325),FVector(100,620,50),TEXT("Gold"),false,true},
 {FVector(150,-300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(150,300,90),FVector(65,65,180),TEXT("Stone"),false,true},
 {FVector(360,-300,50),FVector(100,100,100),TEXT("Stone"),false,true}
};
static const FPart Parts_SaltFlats[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Sand"),false,true},
 {FVector(150,-300,6),FVector(150,120,12),TEXT("Stone"),false,false},
 {FVector(150,300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(360,-300,6),FVector(150,120,12),TEXT("Stone"),false,false}
};
static const FPart Parts_Canyon[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Rock"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Rock"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(150,300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(360,-300,70),FVector(140,120,140),TEXT("Rock"),true,true}
};
static const FPart Parts_OasisVillage[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(150,-300,130),FVector(120,120,260),TEXT("Leaf"),true,true},
 {FVector(150,300,105),FVector(180,120,210),TEXT("Wood"),false,true},
 {FVector(150,300,235),FVector(200,150,18),TEXT("ClothBlue"),false,true},
 {FVector(360,-300,35),FVector(55,55,70),TEXT("Gold"),true,true}
};
static const FPart Parts_Waterfall[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,115),FVector(40,130,230),TEXT("ClothBlue"),false,false},
 {FVector(150,300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(360,-300,4),FVector(220,200,8),TEXT("ClothBlue"),false,false}
};
static const FPart Parts_Reeds[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,65),FVector(70,70,130),TEXT("Leaf"),false,false},
 {FVector(150,300,65),FVector(70,70,130),TEXT("Leaf"),false,false},
 {FVector(360,-300,4),FVector(220,200,8),TEXT("ClothBlue"),false,false}
};
static const FPart Parts_CrystalCave[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Rock"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Rock"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,82.5),FVector(55,55,165),TEXT("ClothBlue"),true,true},
 {FVector(150,300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(360,-300,82.5),FVector(55,55,165),TEXT("ClothBlue"),true,true}
};
static const FPart Parts_UndergroundRiver[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Rock"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Rock"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,4),FVector(220,200,8),TEXT("ClothBlue"),false,false},
 {FVector(150,300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(360,-300,17.5),FVector(200,120,35),TEXT("Wood"),false,true}
};
static const FPart Parts_CloudPalace[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Cloud"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(150,300,90),FVector(65,65,180),TEXT("Stone"),false,true},
 {FVector(360,-300,45),FVector(200,180,90),TEXT("Cloud"),true,false}
};
static const FPart Parts_CloudBridge[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,55),FVector(220,20,110),TEXT("Stone"),false,true},
 {FVector(150,300,45),FVector(200,180,90),TEXT("Cloud"),true,false},
 {FVector(360,-300,55),FVector(220,20,110),TEXT("Stone"),false,true}
};
static const FPart Parts_FloatingIsland[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Cloud"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,130),FVector(120,120,260),TEXT("Leaf"),true,true},
 {FVector(150,300,45),FVector(200,180,90),TEXT("Cloud"),true,false},
 {FVector(360,-300,70),FVector(140,120,140),TEXT("Rock"),true,true}
};
static const FPart Parts_SkyHarbor[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Cloud"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,15),FVector(210,110,30),TEXT("Wood"),false,true},
 {FVector(150,300,27.5),FVector(190,85,55),TEXT("Wood"),false,true},
 {FVector(360,-300,40),FVector(80,80,80),TEXT("Wood"),false,true}
};
static const FPart Parts_WindShrine[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Cloud"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(150,300,50),FVector(100,100,100),TEXT("Stone"),false,true},
 {FVector(360,-300,120),FVector(85,85,240),TEXT("Wood"),false,true}
};
static const FPart Parts_CloudGarden[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Leaf"),false,true},
 {FVector(150,-300,45),FVector(200,180,90),TEXT("Cloud"),true,false},
 {FVector(150,300,130),FVector(120,120,260),TEXT("Leaf"),true,true},
 {FVector(360,-300,20),FVector(160,100,40),TEXT("Leaf"),false,true}
};
static const FPart Parts_SkyArchive[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,105),FVector(55,180,210),TEXT("Wood"),false,true},
 {FVector(150,300,42.5),FVector(140,70,85),TEXT("Wood"),false,true},
 {FVector(360,-300,35),FVector(70,70,70),TEXT("Gold"),true,false}
};
static const FPart Parts_StormTower[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(270,0,15),FVector(55,150,30),TEXT("Stone"),false,true},
 {FVector(325,0,30),FVector(55,150,60),TEXT("Stone"),false,true},
 {FVector(380,0,45),FVector(55,150,90),TEXT("Stone"),false,true},
 {FVector(435,0,60),FVector(55,150,120),TEXT("Stone"),false,true},
 {FVector(150,-300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(150,300,82.5),FVector(55,55,165),TEXT("ClothBlue"),true,true},
 {FVector(360,-300,45),FVector(200,180,90),TEXT("Cloud"),true,false}
};
static const FPart Parts_SunTerrace[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,55),FVector(220,20,110),TEXT("Stone"),false,true},
 {FVector(150,300,55),FVector(110,110,110),TEXT("Gold"),true,false},
 {FVector(360,-300,25),FVector(130,45,50),TEXT("Wood"),false,true}
};
static const FPart Parts_MoonGallery[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,55),FVector(110,110,110),TEXT("Cloud"),true,false},
 {FVector(150,300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(360,-300,90),FVector(25,140,180),TEXT("ClothBlue"),false,true}
};
static const FPart Parts_StarChamber[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,35),FVector(70,70,70),TEXT("Gold"),true,false},
 {FVector(150,300,35),FVector(70,70,70),TEXT("Gold"),true,false},
 {FVector(360,-300,50),FVector(100,100,100),TEXT("Stone"),false,true}
};
static const FPart Parts_PortalNexus[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(150,-300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(150,300,50),FVector(100,100,100),TEXT("Stone"),false,true},
 {FVector(360,-300,155),FVector(65,65,310),TEXT("Stone"),false,true}
};
static const FPart Parts_FrozenForest[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Leaf"),false,true},
 {FVector(150,-300,120),FVector(115,115,240),TEXT("Ice"),true,true},
 {FVector(150,300,120),FVector(115,115,240),TEXT("Ice"),true,true},
 {FVector(360,-300,70),FVector(140,120,140),TEXT("Rock"),true,true}
};
static const FPart Parts_IcePalace[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(120,-260,165),FVector(100,100,330),TEXT("Stone"),false,true},
 {FVector(120,260,165),FVector(100,100,330),TEXT("Stone"),false,true},
 {FVector(120,0,325),FVector(100,620,50),TEXT("Gold"),false,true},
 {FVector(150,-300,155),FVector(65,65,310),TEXT("Ice"),false,true},
 {FVector(150,300,155),FVector(65,65,310),TEXT("Ice"),false,true},
 {FVector(360,-300,90),FVector(100,100,180),TEXT("Gold"),false,true}
};
static const FPart Parts_EmberValley[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Sand"),false,true},
 {FVector(150,-300,32.5),FVector(65,65,65),TEXT("Ember"),true,false},
 {FVector(150,300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(360,-300,32.5),FVector(65,65,65),TEXT("Ember"),true,false}
};
static const FPart Parts_ObsidianHall[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(150,300,155),FVector(65,65,310),TEXT("Stone"),false,true},
 {FVector(360,-300,50),FVector(100,100,100),TEXT("Stone"),false,true}
};
static const FPart Parts_MirrorCity[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(150,-300,90),FVector(25,140,180),TEXT("ClothBlue"),false,true},
 {FVector(150,300,90),FVector(25,140,180),TEXT("ClothBlue"),false,true},
 {FVector(360,-300,155),FVector(65,65,310),TEXT("Stone"),false,true}
};
static const FPart Parts_TimeLibrary[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(570,0,150),FVector(40,1000,300),TEXT("Stone"),false,true},
 {FVector(130,-480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(130,480,150),FVector(850,40,300),TEXT("Stone"),false,true},
 {FVector(150,-300,105),FVector(55,180,210),TEXT("Wood"),false,true},
 {FVector(150,300,50),FVector(45,100,100),TEXT("Gold"),false,true},
 {FVector(360,-300,42.5),FVector(140,70,85),TEXT("Wood"),false,true}
};
static const FPart Parts_AncientForest[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Leaf"),false,true},
 {FVector(150,-300,130),FVector(120,120,260),TEXT("Leaf"),true,true},
 {FVector(150,300,130),FVector(120,120,260),TEXT("Leaf"),true,true},
 {FVector(360,-300,70),FVector(140,120,140),TEXT("Rock"),true,true}
};
static const FPart Parts_GiantTree[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Leaf"),false,true},
 {FVector(150,-300,200),FVector(190,190,400),TEXT("Leaf"),true,true},
 {FVector(150,300,130),FVector(120,120,260),TEXT("Leaf"),true,true},
 {FVector(360,-300,27.5),FVector(150,75,55),TEXT("Wood"),false,true}
};
static const FPart Parts_SunkenRuins[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,90),FVector(85,150,180),TEXT("Stone"),false,true},
 {FVector(150,300,4),FVector(220,200,8),TEXT("ClothBlue"),false,false},
 {FVector(360,-300,155),FVector(65,65,310),TEXT("Stone"),false,true}
};
static const FPart Parts_TwilightCliff[]={
 {FVector(0,0,-10),FVector(1200,1000,20),TEXT("Stone"),false,true},
 {FVector(0,-470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(0,470,50),FVector(1100,25,100),TEXT("Stone"),false,true},
 {FVector(150,-300,70),FVector(140,120,140),TEXT("Rock"),true,true},
 {FVector(150,300,55),FVector(220,20,110),TEXT("Stone"),false,true},
 {FVector(360,-300,35),FVector(70,70,70),TEXT("Gold"),true,false}
};
static const FLocation Locations[]={
 {TEXT("Market"),TEXT("City"),FVector(-400,0,110),Parts_Market,UE_ARRAY_COUNT(Parts_Market)},
 {TEXT("CityGate"),TEXT("City"),FVector(-400,0,110),Parts_CityGate,UE_ARRAY_COUNT(Parts_CityGate)},
 {TEXT("OldHouse"),TEXT("City"),FVector(-400,0,110),Parts_OldHouse,UE_ARRAY_COUNT(Parts_OldHouse)},
 {TEXT("MerchantHome"),TEXT("City"),FVector(-400,0,110),Parts_MerchantHome,UE_ARRAY_COUNT(Parts_MerchantHome)},
 {TEXT("GuardHome"),TEXT("City"),FVector(-400,0,110),Parts_GuardHome,UE_ARRAY_COUNT(Parts_GuardHome)},
 {TEXT("ScholarHome"),TEXT("City"),FVector(-400,0,110),Parts_ScholarHome,UE_ARRAY_COUNT(Parts_ScholarHome)},
 {TEXT("ArtisanHome"),TEXT("City"),FVector(-400,0,110),Parts_ArtisanHome,UE_ARRAY_COUNT(Parts_ArtisanHome)},
 {TEXT("MediaPlatform"),TEXT("City"),FVector(-400,0,110),Parts_MediaPlatform,UE_ARRAY_COUNT(Parts_MediaPlatform)},
 {TEXT("Square"),TEXT("City"),FVector(-400,0,110),Parts_Square,UE_ARRAY_COUNT(Parts_Square)},
 {TEXT("SpiceAlley"),TEXT("City"),FVector(-400,0,110),Parts_SpiceAlley,UE_ARRAY_COUNT(Parts_SpiceAlley)},
 {TEXT("TextileMarket"),TEXT("City"),FVector(-400,0,110),Parts_TextileMarket,UE_ARRAY_COUNT(Parts_TextileMarket)},
 {TEXT("Smithy"),TEXT("City"),FVector(-400,0,110),Parts_Smithy,UE_ARRAY_COUNT(Parts_Smithy)},
 {TEXT("Inn"),TEXT("City"),FVector(-400,0,110),Parts_Inn,UE_ARRAY_COUNT(Parts_Inn)},
 {TEXT("CityLibrary"),TEXT("City"),FVector(-400,0,110),Parts_CityLibrary,UE_ARRAY_COUNT(Parts_CityLibrary)},
 {TEXT("GuardHall"),TEXT("City"),FVector(-400,0,110),Parts_GuardHall,UE_ARRAY_COUNT(Parts_GuardHall)},
 {TEXT("ClockTower"),TEXT("City"),FVector(-400,0,110),Parts_ClockTower,UE_ARRAY_COUNT(Parts_ClockTower)},
 {TEXT("CanalBridge"),TEXT("City"),FVector(-400,0,110),Parts_CanalBridge,UE_ARRAY_COUNT(Parts_CanalBridge)},
 {TEXT("Docks"),TEXT("City"),FVector(-400,0,110),Parts_Docks,UE_ARRAY_COUNT(Parts_Docks)},
 {TEXT("Palace"),TEXT("Palace"),FVector(-400,0,110),Parts_Palace,UE_ARRAY_COUNT(Parts_Palace)},
 {TEXT("Garden"),TEXT("Palace"),FVector(-400,0,110),Parts_Garden,UE_ARRAY_COUNT(Parts_Garden)},
 {TEXT("EastBalcony"),TEXT("Palace"),FVector(-400,0,110),Parts_EastBalcony,UE_ARRAY_COUNT(Parts_EastBalcony)},
 {TEXT("WestBalcony"),TEXT("Palace"),FVector(-400,0,110),Parts_WestBalcony,UE_ARRAY_COUNT(Parts_WestBalcony)},
 {TEXT("RoyalBalcony"),TEXT("Palace"),FVector(-400,0,110),Parts_RoyalBalcony,UE_ARRAY_COUNT(Parts_RoyalBalcony)},
 {TEXT("Throne"),TEXT("Palace"),FVector(-400,0,110),Parts_Throne,UE_ARRAY_COUNT(Parts_Throne)},
 {TEXT("RoyalSuite"),TEXT("Palace"),FVector(-400,0,110),Parts_RoyalSuite,UE_ARRAY_COUNT(Parts_RoyalSuite)},
 {TEXT("Banquet"),TEXT("Palace"),FVector(-400,0,110),Parts_Banquet,UE_ARRAY_COUNT(Parts_Banquet)},
 {TEXT("Council"),TEXT("Palace"),FVector(-400,0,110),Parts_Council,UE_ARRAY_COUNT(Parts_Council)},
 {TEXT("PalaceLibrary"),TEXT("Palace"),FVector(-400,0,110),Parts_PalaceLibrary,UE_ARRAY_COUNT(Parts_PalaceLibrary)},
 {TEXT("Kitchen"),TEXT("Palace"),FVector(-400,0,110),Parts_Kitchen,UE_ARRAY_COUNT(Parts_Kitchen)},
 {TEXT("MirrorHall"),TEXT("Palace"),FVector(-400,0,110),Parts_MirrorHall,UE_ARRAY_COUNT(Parts_MirrorHall)},
 {TEXT("Servants"),TEXT("Palace"),FVector(-400,0,110),Parts_Servants,UE_ARRAY_COUNT(Parts_Servants)},
 {TEXT("Treasury"),TEXT("Palace"),FVector(-400,0,110),Parts_Treasury,UE_ARRAY_COUNT(Parts_Treasury)},
 {TEXT("Observatory"),TEXT("Palace"),FVector(-400,0,110),Parts_Observatory,UE_ARRAY_COUNT(Parts_Observatory)},
 {TEXT("Desert"),TEXT("Desert"),FVector(-400,0,110),Parts_Desert,UE_ARRAY_COUNT(Parts_Desert)},
 {TEXT("Lake"),TEXT("Desert"),FVector(-400,0,110),Parts_Lake,UE_ARRAY_COUNT(Parts_Lake)},
 {TEXT("FishOasis"),TEXT("Desert"),FVector(-400,0,110),Parts_FishOasis,UE_ARRAY_COUNT(Parts_FishOasis)},
 {TEXT("Cave"),TEXT("Desert"),FVector(-400,0,110),Parts_Cave,UE_ARRAY_COUNT(Parts_Cave)},
 {TEXT("Dunes"),TEXT("Desert"),FVector(-400,0,110),Parts_Dunes,UE_ARRAY_COUNT(Parts_Dunes)},
 {TEXT("Caravan"),TEXT("Desert"),FVector(-400,0,110),Parts_Caravan,UE_ARRAY_COUNT(Parts_Caravan)},
 {TEXT("Temple"),TEXT("Desert"),FVector(-400,0,110),Parts_Temple,UE_ARRAY_COUNT(Parts_Temple)},
 {TEXT("SaltFlats"),TEXT("Desert"),FVector(-400,0,110),Parts_SaltFlats,UE_ARRAY_COUNT(Parts_SaltFlats)},
 {TEXT("Canyon"),TEXT("Desert"),FVector(-400,0,110),Parts_Canyon,UE_ARRAY_COUNT(Parts_Canyon)},
 {TEXT("OasisVillage"),TEXT("Desert"),FVector(-400,0,110),Parts_OasisVillage,UE_ARRAY_COUNT(Parts_OasisVillage)},
 {TEXT("Waterfall"),TEXT("Desert"),FVector(-400,0,110),Parts_Waterfall,UE_ARRAY_COUNT(Parts_Waterfall)},
 {TEXT("Reeds"),TEXT("Desert"),FVector(-400,0,110),Parts_Reeds,UE_ARRAY_COUNT(Parts_Reeds)},
 {TEXT("CrystalCave"),TEXT("Desert"),FVector(-400,0,110),Parts_CrystalCave,UE_ARRAY_COUNT(Parts_CrystalCave)},
 {TEXT("UndergroundRiver"),TEXT("Desert"),FVector(-400,0,110),Parts_UndergroundRiver,UE_ARRAY_COUNT(Parts_UndergroundRiver)},
 {TEXT("CloudPalace"),TEXT("Sky"),FVector(-400,0,110),Parts_CloudPalace,UE_ARRAY_COUNT(Parts_CloudPalace)},
 {TEXT("CloudBridge"),TEXT("Sky"),FVector(-400,0,110),Parts_CloudBridge,UE_ARRAY_COUNT(Parts_CloudBridge)},
 {TEXT("FloatingIsland"),TEXT("Sky"),FVector(-400,0,110),Parts_FloatingIsland,UE_ARRAY_COUNT(Parts_FloatingIsland)},
 {TEXT("SkyHarbor"),TEXT("Sky"),FVector(-400,0,110),Parts_SkyHarbor,UE_ARRAY_COUNT(Parts_SkyHarbor)},
 {TEXT("WindShrine"),TEXT("Sky"),FVector(-400,0,110),Parts_WindShrine,UE_ARRAY_COUNT(Parts_WindShrine)},
 {TEXT("CloudGarden"),TEXT("Sky"),FVector(-400,0,110),Parts_CloudGarden,UE_ARRAY_COUNT(Parts_CloudGarden)},
 {TEXT("SkyArchive"),TEXT("Sky"),FVector(-400,0,110),Parts_SkyArchive,UE_ARRAY_COUNT(Parts_SkyArchive)},
 {TEXT("StormTower"),TEXT("Sky"),FVector(-400,0,110),Parts_StormTower,UE_ARRAY_COUNT(Parts_StormTower)},
 {TEXT("SunTerrace"),TEXT("Sky"),FVector(-400,0,110),Parts_SunTerrace,UE_ARRAY_COUNT(Parts_SunTerrace)},
 {TEXT("MoonGallery"),TEXT("Sky"),FVector(-400,0,110),Parts_MoonGallery,UE_ARRAY_COUNT(Parts_MoonGallery)},
 {TEXT("StarChamber"),TEXT("Sky"),FVector(-400,0,110),Parts_StarChamber,UE_ARRAY_COUNT(Parts_StarChamber)},
 {TEXT("PortalNexus"),TEXT("Other"),FVector(-400,0,110),Parts_PortalNexus,UE_ARRAY_COUNT(Parts_PortalNexus)},
 {TEXT("FrozenForest"),TEXT("Other"),FVector(-400,0,110),Parts_FrozenForest,UE_ARRAY_COUNT(Parts_FrozenForest)},
 {TEXT("IcePalace"),TEXT("Other"),FVector(-400,0,110),Parts_IcePalace,UE_ARRAY_COUNT(Parts_IcePalace)},
 {TEXT("EmberValley"),TEXT("Other"),FVector(-400,0,110),Parts_EmberValley,UE_ARRAY_COUNT(Parts_EmberValley)},
 {TEXT("ObsidianHall"),TEXT("Other"),FVector(-400,0,110),Parts_ObsidianHall,UE_ARRAY_COUNT(Parts_ObsidianHall)},
 {TEXT("MirrorCity"),TEXT("Other"),FVector(-400,0,110),Parts_MirrorCity,UE_ARRAY_COUNT(Parts_MirrorCity)},
 {TEXT("TimeLibrary"),TEXT("Other"),FVector(-400,0,110),Parts_TimeLibrary,UE_ARRAY_COUNT(Parts_TimeLibrary)},
 {TEXT("AncientForest"),TEXT("Other"),FVector(-400,0,110),Parts_AncientForest,UE_ARRAY_COUNT(Parts_AncientForest)},
 {TEXT("GiantTree"),TEXT("Other"),FVector(-400,0,110),Parts_GiantTree,UE_ARRAY_COUNT(Parts_GiantTree)},
 {TEXT("SunkenRuins"),TEXT("Other"),FVector(-400,0,110),Parts_SunkenRuins,UE_ARRAY_COUNT(Parts_SunkenRuins)},
 {TEXT("TwilightCliff"),TEXT("Other"),FVector(-400,0,110),Parts_TwilightCliff,UE_ARRAY_COUNT(Parts_TwilightCliff)}
};
}
