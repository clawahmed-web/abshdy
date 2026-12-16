#if WITH_EDITOR && WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInterface.h"
#include "Engine/Texture2D.h"
#include "Sound/SoundWave.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FCrossingOpeningEnvironmentAssets,"Crossing.Assets.OpeningEnvironment",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FCrossingOpeningEnvironmentAssets::RunTest(const FString& Parameters){
 (void)Parameters;
 const TCHAR* Meshes[]={TEXT("Rock"),TEXT("Reeds"),TEXT("Wheat"),TEXT("Palm"),TEXT("Jar"),TEXT("Capital"),TEXT("Arch"),TEXT("Crate"),TEXT("Bench"),TEXT("Lantern")};
 const TCHAR* Materials[]={TEXT("Earth"),TEXT("Sand"),TEXT("Stone"),TEXT("Crop"),TEXT("Water"),TEXT("Wood"),TEXT("Gold"),TEXT("Fabric")};
 for(const TCHAR* Key:Meshes){
  const FString N=FString(TEXT("SM_"))+Key;
  const FString P=FString(TEXT("/Game/Generated/OpeningArt/Meshes/"))+N+TEXT(".")+N;
  auto* M=LoadObject<UStaticMesh>(nullptr,*P);
  if(TestNotNull(P,M))TestTrue(TEXT("Mesh bounds are nondegenerate"),M->GetBounds().BoxExtent.GetMin()>.005);
 }
 for(const TCHAR* Key:Materials){
  const FString M=FString(TEXT("M_"))+Key,T=FString(TEXT("T_"))+Key;
  const FString MP=FString(TEXT("/Game/Generated/OpeningArt/Materials/"))+M+TEXT(".")+M;
  const FString TP=FString(TEXT("/Game/Generated/OpeningArt/Textures/"))+T+TEXT(".")+T;
  TestNotNull(MP,LoadObject<UMaterialInterface>(nullptr,*MP));
  auto* Texture=LoadObject<UTexture2D>(nullptr,*TP);
  if(TestNotNull(TP,Texture))TestTrue(TEXT("Texture dimensions positive"),Texture->GetSizeX()>0&&Texture->GetSizeY()>0);
 }
 const TCHAR* Audio[]={TEXT("FarmDay"),TEXT("FarmNight"),TEXT("Canal"),TEXT("DesertWind"),TEXT("CityDay"),TEXT("CityNight"),TEXT("Interior"),TEXT("Rain"),TEXT("Wind"),TEXT("Exploration"),TEXT("Mystery"),TEXT("Tension"),TEXT("Trust"),TEXT("Royal")};
 for(const TCHAR* Key:Audio){
  const FString P=FString(TEXT("/Game/Generated/Audio/Opening/"))+Key+TEXT(".")+Key;
  TestNotNull(P,LoadObject<USoundWave>(nullptr,*P));
 }
 return true;
}
#endif
