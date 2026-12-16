#include "CrossingOpeningGameMode.h"
#include "CrossingOpeningActivityClock.h"
#include "CrossingOpeningChoicePlan.h"
#include "CrossingOpeningReplay.h"
#include "CrossingOpeningPresentationPolicy.h"
#include "CrossingOpeningDecorPlan.h"
#include "CrossingOpeningClock.h"
#include "CrossingOpeningWeather.h"
#include "CrossingOpeningAudio.h"
#include "CrossingOpeningDialogue.h"
#include "CrossingOpeningCinematics.h"
#include "CrossingOpeningMap.h"
#include "CrossingOpeningStreaming.h"
#include "CrossingOpeningAbilities.h"
#include "CrossingOpeningHistory.h"
#include "GameFramework/GameUserSettings.h"
#include "GameFramework/TouchInterface.h"
#include "Engine/Engine.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "CollisionQueryParams.h"
#include "CollisionShape.h"
#include "Components/CapsuleComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Engine/StaticMeshActor.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Components/AudioComponent.h"
#include "Sound/SoundBase.h"
#include "Engine/ExponentialHeightFog.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "CrossingOpeningRelationships.h"
#include "CrossingOpeningQuests.h"
#include "CrossingOpeningReactions.h"
#include "CrossingOpeningHUD.h"
#include "CrossingCharacter.h"
#include "CrossingAppearanceProfile.h"
#include "CrossingNPC.h"
#include "Engine/DirectionalLight.h"
#include "Engine/SkyLight.h"
#include "Engine/PointLight.h"
#include "Components/PointLightComponent.h"
#include "Components/LightComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/TextRenderComponent.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMemory.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Misc/Guid.h"

namespace {
 bool OpeningAutomationMode(){
#if WITH_DEV_AUTOMATION_TESTS
  return FParse::Param(FCommandLine::Get(),TEXT("CrossingOpeningAutomation"));
#else
  return false;
#endif
 }
 FString OpeningSavedDirectory(){
  if(!OpeningAutomationMode())return FPaths::ProjectSavedDir();
  static const FString Isolated=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation"),TEXT("Opening-")+FGuid::NewGuid().ToString());
  return Isolated;
 }
 FString OpeningCheckpointPath(){return FPaths::Combine(OpeningSavedDirectory(),TEXT("CrossingOpeningCheckpoint.txt"));}
 // Each current demo stage has exactly one route. Persist its complete ordered stage trail.
 FString OpeningRoute(ECrossingOpeningStage Stage){
  using namespace CrossingOpeningHistory;
  const int Current=static_cast<int>(Stage);
  if(!ValidStage(Current))return FString();
  FString Route;
  for(int Node=Current;Node>=0;Node=Nodes[Node].parent)
   Route=Route.IsEmpty()?FString::FromInt(Node):FString::FromInt(Node)+TEXT(",")+Route;
  return Route;
 }
 using namespace CrossingOpeningRelationships;
 static_assert(static_cast<int>(ECrossingOpeningStage::Farm)==0 && static_cast<int>(ECrossingOpeningStage::Canal)==1 && static_cast<int>(ECrossingOpeningStage::Desert)==2 && static_cast<int>(ECrossingOpeningStage::HomeEnd)==3 && static_cast<int>(ECrossingOpeningStage::CityEntry)==4 && static_cast<int>(ECrossingOpeningStage::Arrest)==5 && static_cast<int>(ECrossingOpeningStage::Prison)==6 && static_cast<int>(ECrossingOpeningStage::King)==7 && static_cast<int>(ECrossingOpeningStage::RoyalStatus)==8 && static_cast<int>(ECrossingOpeningStage::Coronation)==9 && static_cast<int>(ECrossingOpeningStage::EscapePending)==10 && static_cast<int>(ECrossingOpeningStage::StayPending)==11,"Opening stage IDs changed");
 bool WriteOpeningCheckpoint(ECrossingOpeningStage Stage,uint8 Memory,int32 Minute,uint8 Completed,int32 Energy,const CrossingOpeningNeeds::State& Needs,const CrossingOpeningInventory::State& Inventory,const CrossingOpeningEnvironment::State& Environment,const FString& Path=OpeningCheckpointPath()){
  if(!CrossingOpeningEnvironment::Valid(Environment,static_cast<int>(Stage)))return false;
  const std::string EnvironmentData=CrossingOpeningEnvironment::Encode(Environment);
  if(!CrossingOpeningInventory::ValidOpening(Inventory,static_cast<int>(Stage),Needs.drinkStage!=0))return false;
  const std::string InventoryData=CrossingOpeningInventory::Encode(Inventory);
  if(!CrossingOpeningNeeds::ValidOpening(Needs,static_cast<int>(Stage)))return false;
  const std::string NeedsData=CrossingOpeningNeeds::Encode(Needs);
  if(!CrossingOpeningAbilities::Valid(static_cast<int>(Stage),Completed,Energy))return false;
  if(!CrossingOpeningClock::Valid(Minute))return false;
  const FString Temp=Path+TEXT(".tmp");
  const FString Route=OpeningRoute(Stage);if(Route.IsEmpty()||!CrossingOpeningReplay::Reachable(static_cast<int>(Stage),Memory))return false;
  IFileManager::Get().MakeDirectory(*FPaths::GetPath(Path),true);
  if(!FFileHelper::SaveStringToFile(FString::Printf(TEXT("9:%d:%s:%d:%d:%d:%d:%s:%s:%s"),static_cast<int32>(Stage),*Route,static_cast<int32>(Memory),Minute,static_cast<int32>(Completed),Energy,UTF8_TO_TCHAR(NeedsData.c_str()),UTF8_TO_TCHAR(InventoryData.c_str()),UTF8_TO_TCHAR(EnvironmentData.c_str())),*Temp))return false;
  return IFileManager::Get().Move(*Path,*Temp,true,true);
 }
 bool ReadOpeningCheckpoint(ECrossingOpeningStage& Stage,uint8& Memory,int32& Minute,uint8& Completed,int32& Energy,CrossingOpeningNeeds::State& Needs,CrossingOpeningInventory::State& Inventory,CrossingOpeningEnvironment::State& Environment,const FString& Path=OpeningCheckpointPath()){
  FString Data,Version,Payload,Value,Route,MemoryValue,MinuteValue,CompletedValue,EnergyValue,NeedsValue,InventoryValue,EnvironmentValue;
  if(!FFileHelper::LoadFileToString(Data,*Path)||!Data.Split(TEXT(":"),&Version,&Payload))return false;
  if(Version==TEXT("1"))Value=Payload;
  else if(Version==TEXT("2")){if(!Payload.Split(TEXT(":"),&Value,&Route))return false;}
  else if(Version==TEXT("3")||Version==TEXT("4")){FString Rest;if(!Payload.Split(TEXT(":"),&Value,&Rest)||!Rest.Split(TEXT(":"),&Route,&MemoryValue))return false;}
  else if(Version==TEXT("5")){FString Rest,Tail;if(!Payload.Split(TEXT(":"),&Value,&Rest)||!Rest.Split(TEXT(":"),&Route,&Tail)||!Tail.Split(TEXT(":"),&MemoryValue,&MinuteValue))return false;}
  else if(Version==TEXT("6")||Version==TEXT("7")||Version==TEXT("8")||Version==TEXT("9")){
   FString Rest,Tail,More,Last,Final;
   if(!Payload.Split(TEXT(":"),&Value,&Rest)||!Rest.Split(TEXT(":"),&Route,&Tail)||!Tail.Split(TEXT(":"),&MemoryValue,&More)||!More.Split(TEXT(":"),&MinuteValue,&Last)||!Last.Split(TEXT(":"),&CompletedValue,&Final))return false;
   if(Version==TEXT("7")||Version==TEXT("8")||Version==TEXT("9")){FString TailNeeds;if(!Final.Split(TEXT(":"),&EnergyValue,&TailNeeds))return false;if(Version==TEXT("8")||Version==TEXT("9")){FString TailInventory;if(!TailNeeds.Split(TEXT(":"),&NeedsValue,&TailInventory))return false;if(Version==TEXT("9")){if(!TailInventory.Split(TEXT(":"),&InventoryValue,&EnvironmentValue))return false;}else InventoryValue=TailInventory;}else NeedsValue=TailNeeds;}else EnergyValue=Final;
  }
  else return false;
  if(Value.Len()>2||!Value.IsNumeric())return false;
  const int32 N=FCString::Atoi(*Value);
  if(N<0||N>static_cast<int32>(ECrossingOpeningStage::StayPending)||Value!=FString::FromInt(N))return false;
  const auto Candidate=static_cast<ECrossingOpeningStage>(N);
  if(Version!=TEXT("1")&&Route!=OpeningRoute(Candidate))return false;
  uint8 LoadedMemory=0;
  if(Version==TEXT("3")||Version==TEXT("4")||Version==TEXT("5")||Version==TEXT("6")||Version==TEXT("7")||Version==TEXT("8")||Version==TEXT("9")){
   if(MemoryValue.IsEmpty()||MemoryValue.Len()>2||!MemoryValue.IsNumeric())return false;
   const int32 M=FCString::Atoi(*MemoryValue);
   if(M<0||M>(Version==TEXT("3")?3:15)||MemoryValue!=FString::FromInt(M)||!CrossingOpeningReplay::Reachable(N,static_cast<unsigned>(M)))return false;
   LoadedMemory=static_cast<uint8>(M);
  }
  int32 LoadedMinute=CrossingOpeningClock::StartMinute;
  if(Version==TEXT("5")||Version==TEXT("6")||Version==TEXT("7")||Version==TEXT("8")||Version==TEXT("9")){
   if(MinuteValue.IsEmpty()||MinuteValue.Len()>9||!MinuteValue.IsNumeric())return false;
   LoadedMinute=FCString::Atoi(*MinuteValue);
   if(MinuteValue!=FString::FromInt(LoadedMinute)||!CrossingOpeningClock::Valid(LoadedMinute))return false;
  }
  int32 LoadedCompleted=0,LoadedEnergy=100;
  if(Version==TEXT("6")||Version==TEXT("7")||Version==TEXT("8")||Version==TEXT("9")){
   if(CompletedValue.IsEmpty()||CompletedValue.Len()>2||!CompletedValue.IsNumeric()||EnergyValue.IsEmpty()||EnergyValue.Len()>3||!EnergyValue.IsNumeric())return false;
   LoadedCompleted=FCString::Atoi(*CompletedValue);LoadedEnergy=FCString::Atoi(*EnergyValue);
   if(CompletedValue!=FString::FromInt(LoadedCompleted)||EnergyValue!=FString::FromInt(LoadedEnergy)||!CrossingOpeningAbilities::Valid(N,static_cast<unsigned>(LoadedCompleted),LoadedEnergy))return false;
  }
  auto LoadedNeeds=CrossingOpeningNeeds::Legacy(N);
  if(Version==TEXT("7")||Version==TEXT("8")||Version==TEXT("9")){
   FTCHARToUTF8 Bytes(*NeedsValue);
   if(!CrossingOpeningNeeds::Decode(std::string_view(Bytes.Get(),Bytes.Length()),LoadedNeeds)||!CrossingOpeningNeeds::ValidOpening(LoadedNeeds,N))return false;
  }
  auto LoadedInventory=CrossingOpeningInventory::Legacy(LoadedNeeds.drinkStage!=0);
  if(Version==TEXT("8")||Version==TEXT("9")){FTCHARToUTF8 Bytes(*InventoryValue);if(!CrossingOpeningInventory::Decode(std::string_view(Bytes.Get(),Bytes.Length()),LoadedInventory)||!CrossingOpeningInventory::ValidOpening(LoadedInventory,N,LoadedNeeds.drinkStage!=0))return false;}
  CrossingOpeningEnvironment::State LoadedEnvironment;
  if(Version==TEXT("9")){FTCHARToUTF8 Bytes(*EnvironmentValue);if(!CrossingOpeningEnvironment::Decode(std::string_view(Bytes.Get(),Bytes.Length()),N,LoadedEnvironment))return false;}
  Stage=Candidate;Memory=LoadedMemory;Minute=LoadedMinute;Completed=static_cast<uint8>(LoadedCompleted);Energy=LoadedEnergy;Needs=LoadedNeeds;Inventory=LoadedInventory;Environment=LoadedEnvironment;return true;
 }
 FVector OpeningCheckpointPosition(ECrossingOpeningStage Stage){
  switch(Stage){
  case ECrossingOpeningStage::Canal:return FVector(760,0,0);
  case ECrossingOpeningStage::Desert:return FVector(3900,0,0);
  case ECrossingOpeningStage::CityEntry:case ECrossingOpeningStage::Arrest:return FVector(5900,0,0);
  case ECrossingOpeningStage::King:case ECrossingOpeningStage::RoyalStatus:case ECrossingOpeningStage::Coronation:return FVector(7920,0,0);
  case ECrossingOpeningStage::Prison:case ECrossingOpeningStage::EscapePending:case ECrossingOpeningStage::StayPending:return FVector(10200,0,0);
  default:return FVector::ZeroVector;
  }
 }
}
#include "EngineUtils.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Components/StaticMeshComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Camera/PlayerCameraManager.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"
#include "InputCoreTypes.h"
#include "UObject/ConstructorHelpers.h"
ACrossingOpeningGameMode::ACrossingOpeningGameMode(){
 DefaultPawnClass=ACrossingCharacter::StaticClass();HUDClass=ACrossingOpeningHUD::StaticClass();PlayerControllerClass=APlayerController::StaticClass();
 PrimaryActorTick.bCanEverTick=true;
 static ConstructorHelpers::FObjectFinder<UStaticMesh> C(TEXT("/Engine/BasicShapes/Cube.Cube"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> S(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 static ConstructorHelpers::FObjectFinder<UMaterialInterface> M(TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
 Cube=C.Object;Sphere=S.Object;Material=M.Object;
}
bool ACrossingOpeningGameMode::ResetOpeningAutomationStorage(){
 if(!OpeningAutomationMode())return false;
 const FString Directory=OpeningSavedDirectory();
 auto& Files=IFileManager::Get();
 return !Files.DirectoryExists(*Directory)||Files.DeleteDirectory(*Directory,false,true);
}
void ACrossingOpeningGameMode::RestartPlayer(AController* NewPlayer){
 Super::RestartPlayer(NewPlayer);
 if(!IsValid(NewPlayer)||!IsValid(NewPlayer->GetPawn())||bBuilt)return;
 PrepareOpeningArt();
 if(auto* Khaled=Cast<ACrossingCharacter>(NewPlayer->GetPawn()))if(auto* Profile=OpeningAppearances.FindRef(TEXT("Khaled")).Get()){
  if(!Khaled->ApplyProfile(Profile))UE_LOG(LogTemp,Warning,TEXT("Opening Khaled appearance rejected; existing body retained"));
 }
 Origin=NewPlayer->GetPawn()->GetActorLocation();if(!Build()){UE_LOG(LogTemp,Error,TEXT("Opening initial cell build failed"));return;}bBuilt=true;
 ECrossingOpeningStage Saved;uint8 SavedMemory=0;int32 SavedMinute=480,SavedEnergy=100;uint8 SavedCompleted=0;CrossingOpeningNeeds::State SavedNeeds;CrossingOpeningInventory::State SavedInventory;CrossingOpeningEnvironment::State SavedEnvironment;bCheckpointAvailable=ReadOpeningCheckpoint(Saved,SavedMemory,SavedMinute,SavedCompleted,SavedEnergy,SavedNeeds,SavedInventory,SavedEnvironment);
 UpdateOpeningLighting();
 if(auto* PC=Cast<APlayerController>(NewPlayer)){PC->bShowMouseCursor=true;PC->bEnableClickEvents=true;PC->bEnableTouchEvents=true;FInputModeGameAndUI InputMode;InputMode.SetHideCursorDuringCapture(false);PC->SetInputMode(InputMode);PC->SetIgnoreMoveInput(true);PC->SetIgnoreLookInput(true);}
 NewPlayer->SetControlRotation(FRotator(-8,0,0));
 LoadOpeningPreferences();
}
namespace {
 template<typename T>
 T* OpeningArtAsset(const TMap<FName,TSoftObjectPtr<T>>& Overrides,FName Key,const TCHAR* Folder,const TCHAR* Prefix){
  if(const auto* Override=Overrides.Find(Key))if(auto* Asset=Override->LoadSynchronous())return Asset;
  const FString Name=FString(Prefix)+Key.ToString();
  const FString Path=FString::Printf(TEXT("/Game/Generated/OpeningArt/%s/%s.%s"),Folder,*Name,*Name);
  return LoadObject<T>(nullptr,*Path,nullptr,LOAD_NoWarn|LOAD_Quiet);
 }
}
void ACrossingOpeningGameMode::PrepareOpeningArt(){
 OpeningSurfaces.Reset();OpeningDecor.Reset();OpeningAppearances.Reset();
 for(const TCHAR* Key:{TEXT("Earth"),TEXT("Sand"),TEXT("Stone"),TEXT("Crop"),TEXT("Water"),TEXT("Wood"),TEXT("Gold"),TEXT("Fabric")})
  if(auto* Asset=OpeningArtAsset(OpeningSurfaceOverrides,FName(Key),TEXT("Materials"),TEXT("M_")))OpeningSurfaces.Add(FName(Key),Asset);
 for(const TCHAR* Key:{TEXT("Rock"),TEXT("Reeds"),TEXT("Wheat"),TEXT("Palm"),TEXT("Jar"),TEXT("Capital"),TEXT("Arch"),TEXT("Crate"),TEXT("Bench"),TEXT("Lantern")})
  if(auto* Asset=OpeningArtAsset(OpeningDecorOverrides,FName(Key),TEXT("Meshes"),TEXT("SM_")))OpeningDecor.Add(FName(Key),Asset);
 for(const TCHAR* Key:{TEXT("Khaled"),TEXT("Traveller"),TEXT("GuardWest"),TEXT("GuardEast"),TEXT("King"),TEXT("Yamen")})
  if(auto* Asset=OpeningArtAsset(OpeningAppearanceOverrides,FName(Key),TEXT("Profiles"),TEXT("DA_")))OpeningAppearances.Add(FName(Key),Asset);
 UE_LOG(LogTemp,Display,TEXT("Opening art resolved: %d/8 surfaces, %d/10 decor meshes, %d/6 profiles"),OpeningSurfaces.Num(),OpeningDecor.Num(),OpeningAppearances.Num());
}
FString ACrossingOpeningGameMode::GetOpeningArtText()const{
 return FString::Printf(TEXT("Art slots: %d/8 materials | %d/10 meshes | %d/6 profiles"),OpeningSurfaces.Num(),OpeningDecor.Num(),OpeningAppearances.Num());
}
void ACrossingOpeningGameMode::ApplyOpeningSurface(AStaticMeshActor* Actor,FName Surface,const FVector& Size){
 if(!IsValid(Actor)||Surface.IsNone())return;
 auto* Base=OpeningSurfaces.FindRef(Surface).Get();if(!IsValid(Base))return;
 auto* Component=Actor->GetStaticMeshComponent();if(!Component)return;
 if(auto* MID=UMaterialInstanceDynamic::Create(Base,Actor)){
  MID->SetScalarParameterValue(TEXT("Tile"),FMath::Clamp(static_cast<float>(Size.GetMax()/200.0),1.f,12.f));
  Component->SetMaterial(0,MID);
 }
}
void ACrossingOpeningGameMode::AddOpeningDecoration(FName Key,FName Surface,const FVector& Base,const FVector& Size,float Yaw){
 auto* Mesh=OpeningDecor.FindRef(Key).Get();if(!IsValid(Mesh)||!GetWorld())return;
 const auto Bounds=Mesh->GetBounds();
 const FVector Dimensions=Bounds.BoxExtent*2.0;
 if(Dimensions.GetMin()<=.01||Size.GetMin()<=0.)return;
 const FVector Scale=Size/Dimensions;
 const FRotator Rotation(0,Yaw,0);
 // Align the imported mesh's actual bottom to the authored base, regardless of pivot.
 const FVector Offset=Rotation.RotateVector(FVector(-Bounds.Origin.X*Scale.X,-Bounds.Origin.Y*Scale.Y,-(Bounds.Origin.Z-Bounds.BoxExtent.Z)*Scale.Z));
 FActorSpawnParameters Params;Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 auto* Actor=GetWorld()->SpawnActor<AStaticMeshActor>(Origin+Base+Offset,Rotation,Params);if(!Actor)return;
 auto* Component=Actor->GetStaticMeshComponent();Component->SetMobility(EComponentMobility::Movable);
 Component->SetCollisionEnabled(ECollisionEnabled::NoCollision);Component->SetCanEverAffectNavigation(false);
 Component->SetStaticMesh(Mesh);Actor->SetActorScale3D(Scale);
 Actor->Tags.Add(TEXT("OpeningArtDecor"));ApplyOpeningSurface(Actor,Surface,Size);Geometry.Add(Actor);
}
void ACrossingOpeningGameMode::DecorateOpeningCell(int32 CellId){
 using CrossingOpeningStreaming::Cell;
 const auto CellValue=static_cast<Cell>(CellId);
 if(CellValue==Cell::Farm){
  for(float Side:{-1.f,1.f})for(int32 I=0;I<5;++I)
   AddOpeningDecoration(TEXT("Reeds"),TEXT("Crop"),FVector(1005,Side*(145+I*100),-95),FVector(45,50,65),I*37.f);
  for(float Side:{-1.f,1.f})for(int32 I=0;I<2;++I)
   AddOpeningDecoration(TEXT("Rock"),TEXT("Stone"),FVector(-900+I*200,Side*590,-95),FVector(85,65,40),I*71.f);
 }else if(CellValue==Cell::DesertGate){
  for(float Side:{-1.f,1.f})for(int32 I=0;I<6;++I)
   AddOpeningDecoration(TEXT("Rock"),TEXT("Sand"),FVector(3650+I*430,Side*950,-95),FVector(90+I*11,70,45+I*5),I*53.f);
 }
 for(const auto& P:CrossingOpeningDecorPlan::Items)if(P.Cell==CellId)
  AddOpeningDecoration(FName(P.Mesh),FName(P.Surface),FVector(P.X,P.Y,P.Z),FVector(P.W,P.D,P.H),static_cast<float>(P.Yaw));
}
void ACrossingOpeningGameMode::Piece(const FVector& Pos,const FVector& Size,const FLinearColor& Color,bool bSolid,bool bRound,FName Surface){
 auto* Mesh=bRound?Sphere.Get():Cube.Get();if(!Mesh||!GetWorld()){bCellBuildFailed=true;return;}
 FActorSpawnParameters Params;Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 auto* A=GetWorld()->SpawnActor<AStaticMeshActor>(Origin+Pos,FRotator::ZeroRotator,Params);if(!A){bCellBuildFailed=true;return;}
 auto* Component=A->GetStaticMeshComponent();Component->SetMobility(EComponentMobility::Movable);Component->SetStaticMesh(Mesh);
 A->SetActorScale3D(Size/100.f);Component->SetCollisionEnabled(bSolid?ECollisionEnabled::QueryAndPhysics:ECollisionEnabled::NoCollision);
 Component->SetCanEverAffectNavigation(bSolid);
 if(Material){auto* MID=UMaterialInstanceDynamic::Create(Material,A);if(MID){MID->SetVectorParameterValue(TEXT("Color"),Color);MID->SetScalarParameterValue(TEXT("Roughness"),bSolid?.85f:.55f);Component->SetMaterial(0,MID);}}
 ApplyOpeningSurface(A,Surface,Size);Geometry.Add(A);
}
bool ACrossingOpeningGameMode::BuildCell(int32 CellId){
 const auto Cell=static_cast<CrossingOpeningStreaming::Cell>(CellId);
 bCellBuildFailed=false;
 const int32 Start=Geometry.Num();
 const FLinearColor Earth(.22f,.11f,.04f),Crop(.15f,.36f,.08f),Water(.03f,.25f,.48f),Sand(.65f,.43f,.22f),Stone(.44f,.37f,.29f);
 auto Fill=[this](const FVector& Pos,const FLinearColor& Tint,float Intensity,float Radius){
  if(auto* Light=GetWorld()->SpawnActor<APointLight>(Origin+Pos,FRotator::ZeroRotator)){
   auto* C=Cast<UPointLightComponent>(Light->GetLightComponent());if(!C){Light->Destroy();return;}
   C->SetMobility(EComponentMobility::Movable);C->SetLightColor(Tint);C->SetIntensity(Intensity);C->SetAttenuationRadius(Radius);C->SetCastShadows(false);
   Geometry.Add(Light);
  }
 };

 if(Cell==CrossingOpeningStreaming::Cell::Farm){
 // Farm and canal in a single continuous cell; water is a visual proxy, not fluid simulation.
 Piece(FVector(65,0,-110),FVector(2130,1300,30),Earth,true,false,TEXT("Earth"));
 Piece(FVector(300,0,-92),FVector(1250,180,6),Sand,false,false,TEXT("Sand"));
 for(float Side:{-1.f,1.f})for(int32 I=0;I<8;++I){
  Piece(FVector(-250+I*130,Side*350,-80),FVector(90,360,22),Crop,false,false,TEXT("Crop"));
 }
 Piece(FVector(940,0,-80),FVector(70,1300,60),Stone,true,false,TEXT("Stone"));
 Piece(FVector(1130,0,-80),FVector(70,1300,60),Stone,true,false,TEXT("Stone"));
 Piece(FVector(1035,0,-85),FVector(120,1300,8),Water,false,false,TEXT("Water"));
 Piece(FVector(1035,0,30),FVector(50,50,50),FLinearColor(.2f,.8f,1.f),false,true);

 Sign(FVector(1035,0,170),NSLOCTEXT("Opening","CanalMarker","Strange light"));
  Piece(FVector(0,0,-450),FVector(2400,2600,30),Sand);
  for(int I=0;I<3;++I)Piece(FVector(200+I*200,-210,-72),FVector(140,140,46),FLinearColor(.35f,.65f,.72f));
  Sign(FVector(200,-210,135),NSLOCTEXT("Opening","ParkourMarker","Jump onto platforms 1-3"));
  Piece(FVector(-400,420,-65),FVector(50,150,60),Stone);
  Sign(FVector(-560,420,135),NSLOCTEXT("Opening","VaultTrial","Vault [H]"));
  Piece(FVector(-640,-420,-15),FVector(100,150,160),Stone);
  Sign(FVector(-850,-420,135),NSLOCTEXT("Opening","ClimbTrial","Climb [H]"));
  Piece(FVector(-820,560,-15),FVector(150,40,160),Stone);
  Piece(FVector(-720,510,-15),FVector(40,140,160),Stone);
  Piece(FVector(-820,510,-40),FVector(25,25,25),FLinearColor(.8f,.65f,.18f),false,true);
  // Optional fictional rune garden and supply nook, independent of main story.
  AddEnvironmentObject(0,FVector(-180,495,-45),FVector(65,65,100),FLinearColor(.90f,.62f,.15f),true);
  AddEnvironmentObject(1,FVector(0,495,-45),FVector(65,65,100),FLinearColor(.25f,.58f,.90f),true);
  AddEnvironmentObject(2,FVector(180,495,-45),FVector(65,65,100),FLinearColor(.65f,.35f,.85f),true);
  Sign(FVector(-180,495,85),NSLOCTEXT("Opening","RuneSun","Sun"));
  Sign(FVector(0,495,85),NSLOCTEXT("Opening","RuneMoon","Moon"));
  Sign(FVector(180,495,85),NSLOCTEXT("Opening","RuneStar","Star"));
  Sign(FVector(0,390,170),NSLOCTEXT("Opening","RuneClue","Sun then Moon then Star"));
  Piece(FVector(430,495,-5),FVector(25,280,180),Stone);
  Piece(FVector(690,495,-5),FVector(25,280,180),Stone);
  Piece(FVector(560,625,-5),FVector(260,25,180),Stone);
  Piece(FVector(465,355,-5),FVector(65,25,180),Stone);
  Piece(FVector(655,355,-5),FVector(65,25,180),Stone);
  AddEnvironmentObject(3,FVector(560,355,-5),FVector(125,25,180),FLinearColor(.45f,.28f,.13f),true);
  AddEnvironmentObject(4,FVector(560,535,-60),FVector(85,65,50),FLinearColor(.72f,.5f,.15f),true);
  AddEnvironmentObject(6,FVector(560,535,-30),FVector(85,65,10),FLinearColor(.9f,.65f,.22f),false);
  Sign(FVector(560,355,130),NSLOCTEXT("Opening","RuneNook","Rune garden"));
  Fill(FVector(1035,0,120),FLinearColor(.15f,.65f,1.f),1800.f,500.f);
 }else if(Cell==CrossingOpeningStreaming::Cell::DesertGate){
 // A separate desert cell, with a visible city-wall skyline.
 Piece(FVector(5000,0,-110),FVector(4000,2200,30),Sand,true,false,TEXT("Sand"));
 // Catch floors below isolated cells prevent endless falling during greybox exploration.

 for(float Side:{-1.f,1.f}){
  Piece(FVector(6400,Side*530,100),FVector(160,800,390),Stone,true,false,TEXT("Stone"));
  Piece(FVector(6300,Side*150,100),FVector(220,180,390),Stone,true,false,TEXT("Stone"));
  Piece(FVector(6400,Side*900,150),FVector(240,240,490),Stone,true,false,TEXT("Stone"));
 }
 Piece(FVector(6400,0,260),FVector(160,300,60),Stone,true,false,TEXT("Stone"));
 // Additional visible geometry, all still greybox placeholders.
 for(int32 I=0;I<8;++I){
  const float X=3900.f+I*290.f;
  Piece(FVector(X,-780,-85),FVector(230,340,55),Sand,false,true,TEXT("Sand"));
  Piece(FVector(X+120,790,-80),FVector(270,380,70),Sand,false,true,TEXT("Sand"));
 }
 for(float Side:{-1.f,1.f})for(int32 I=0;I<6;++I){
  const float Y=Side*(270.f+I*145.f);
  Piece(FVector(6400,Y,317),FVector(165,75,74),Stone,true,false,TEXT("Stone"));
 }
 for(float Side:{-1.f,1.f}){
  Piece(FVector(6350,Side*150,295),FVector(250,215,40),Stone,true,false,TEXT("Stone"));
  Person(FVector(6170,Side*140,-95),Side<0?FName(TEXT("GuardWest")):FName(TEXT("GuardEast")));
 }
 Person(FVector(4700,-100,-95),TEXT("Traveller"));

 Sign(FVector(4700,-100,140),NSLOCTEXT("Opening","HelpMarker","Traveller"));
 Sign(FVector(6170,0,370),NSLOCTEXT("Opening","GateMarker","City gate"));
  Piece(FVector(5000,0,-450),FVector(2400,2600,30),Sand);
  const int32 BeforeTarget=Geometry.Num();
  Piece(FVector(4250,500,0),FVector(85,85,85),FLinearColor(.65f,.23f,.8f),false,true);
  if(Geometry.Num()>BeforeTarget)Geometry.Last()->Tags.Add(TEXT("OpeningArenaTarget"));
  Sign(FVector(4250,500,155),NSLOCTEXT("Opening","ArenaMarker","Practice arena [B]"));
  Piece(FVector(5520,-930,-30),FVector(200,55,130),Stone);
  Piece(FVector(5620,-830,-30),FVector(55,180,130),Stone);
  Piece(FVector(5520,-830,-40),FVector(25,25,25),FLinearColor(.8f,.65f,.18f),false,true);
  AddEnvironmentObject(5,FVector(5200,650,-20),FVector(35,35,65),FLinearColor(.18f,.75f,.68f),false);
 }else if(Cell==CrossingOpeningStreaming::Cell::Palace||Cell==CrossingOpeningStreaming::Cell::Prison){
  BuildCityInteriors(CellId);
  const bool bPalace=Cell==CrossingOpeningStreaming::Cell::Palace;
  Piece(FVector(bPalace?8500.f:10800.f,0,-450),FVector(2400,2600,30),Sand);
  if(bPalace)Fill(FVector(8550,0,280),FLinearColor(1.f,.72f,.35f),3500.f,850.f);
  else Fill(FVector(10650,0,240),FLinearColor(.55f,.65f,1.f),1600.f,650.f);
 }else return false;
 if(!bCellBuildFailed)DecorateOpeningCell(CellId);
 return !bCellBuildFailed&&Geometry.Num()>Start;
}
void ACrossingOpeningGameMode::DestroyGeometryFrom(int32 Start){
 for(int32 I=Geometry.Num()-1;I>=Start;--I)if(IsValid(Geometry[I]))Geometry[I]->Destroy();
 if(Geometry.Num()>Start)Geometry.RemoveAt(Start,Geometry.Num()-Start);
}
bool ACrossingOpeningGameMode::Build(){
 if(!BuildCell(static_cast<int32>(CrossingOpeningStreaming::Cell::Farm))){DestroyGeometryFrom(0);return false;}
 LoadedCell=static_cast<int32>(CrossingOpeningStreaming::Cell::Farm);
 bool bSun=false,bSky=false;
 for(TActorIterator<ADirectionalLight> It(GetWorld());It;++It){bSun=true;break;}
 for(TActorIterator<ASkyLight> It(GetWorld());It;++It){bSky=true;break;}
 if(!bSun)if(auto* Sun=GetWorld()->SpawnActor<ADirectionalLight>(Origin+FVector(0,0,500),FRotator(-45,-30,0))){
  OpeningSun=Sun;
  Sun->GetLightComponent()->SetMobility(EComponentMobility::Movable);Sun->GetLightComponent()->SetIntensity(3.f);Sun->GetLightComponent()->SetLightColor(FLinearColor(1.f,.89f,.74f));
 }
 if(!bSky)if(auto* Sky=GetWorld()->SpawnActor<ASkyLight>(Origin+FVector(0,0,600),FRotator::ZeroRotator)){
  OpeningSky=Sky;
  Sky->GetLightComponent()->SetMobility(EComponentMobility::Movable);Sky->GetLightComponent()->SetIntensity(.6f);Sky->GetLightComponent()->RecaptureSky();
 }
 // Respect level-authored fog; own only the fallback actor.
 bool bFog=false;
 for(TActorIterator<AExponentialHeightFog> It(GetWorld());It;++It){bFog=true;break;}
 if(!bFog)OpeningFog=GetWorld()->SpawnActor<AExponentialHeightFog>(Origin,FRotator::ZeroRotator);

 return true;
}
void ACrossingOpeningGameMode::Person(const FVector& Pos,FName CharacterRole){
 const FTransform T(FRotator(0,180,0),Origin+Pos);
 auto* NPC=GetWorld()->SpawnActorDeferred<ACrossingNPC>(ACrossingNPC::StaticClass(),T,this,nullptr,ESpawnActorCollisionHandlingMethod::AlwaysSpawn);
 if(!NPC){bCellBuildFailed=true;return;}NPC->CharacterId=CharacterRole;UGameplayStatics::FinishSpawningActor(NPC,T);Geometry.Add(NPC);
 if(auto* Profile=OpeningAppearances.FindRef(CharacterRole).Get())if(!NPC->ApplyProfile(Profile))UE_LOG(LogTemp,Warning,TEXT("Opening NPC appearance rejected for %s; existing body retained"),*CharacterRole.ToString());
 if(OpeningCivilianBehavior)NPC->ConfigureOpeningBehavior(OpeningCivilianBehavior);
}
void ACrossingOpeningGameMode::Sign(const FVector& Pos,const FText& Label){
 auto* A=GetWorld()->SpawnActor<AActor>(Origin+Pos,FRotator(0,180,0));if(!A){bCellBuildFailed=true;return;}
 auto* Text=NewObject<UTextRenderComponent>(A);A->AddInstanceComponent(Text);A->SetRootComponent(Text);
 Text->SetText(Label);Text->SetHorizontalAlignment(EHTA_Center);Text->SetTextRenderColor(FColor(255,220,100));Text->SetWorldSize(32.f);Text->RegisterComponent();A->SetActorLocation(Origin+Pos);Geometry.Add(A);
}
void ACrossingOpeningGameMode::BuildCityInteriors(int32 CellId){
 const FLinearColor Stone(.42f,.37f,.30f),Dark(.16f,.16f,.18f),Gold(.73f,.50f,.12f),Red(.42f,.045f,.06f),Wood(.24f,.12f,.055f);
 // Palace at x=8500; prison at x=10800. Separate rooms avoid accidental cross-scene entry.
 const bool bPalace=CellId==static_cast<int32>(CrossingOpeningStreaming::Cell::Palace);
 {const float X=bPalace?8500.f:10800.f;
  Piece(FVector(X,0,-110),FVector(1600,1200,30),Stone,true,false,TEXT("Stone"));
  Piece(FVector(X+760,0,115),FVector(60,1200,420),Stone,true,false,TEXT("Stone"));
  for(float Side:{-1.f,1.f})Piece(FVector(X,Side*570,115),FVector(1600,60,420),Stone,true,false,TEXT("Stone"));
 }
 if(bPalace){
 for(float Side:{-1.f,1.f})for(float X:{8050.f,8400.f,8750.f}) {
  Piece(FVector(X,Side*410,85),FVector(95,95,360),Stone,true,false,TEXT("Stone"));
  Piece(FVector(X,Side*410,270),FVector(125,125,25),Gold,true,false,TEXT("Gold"));
 }
 Piece(FVector(8550,0,-92),FVector(1100,190,5),Red,false,false,TEXT("Fabric"));
 Piece(FVector(9020,0,-68),FVector(200,360,55),Gold,true,false,TEXT("Gold"));
 Piece(FVector(9050,0,10),FVector(80,105,125),Wood,true,false,TEXT("Wood"));
 Piece(FVector(9100,0,90),FVector(35,105,170),Gold,true,false,TEXT("Gold"));
 Person(FVector(8890,0,-95),TEXT("King"));
 Person(FVector(8250,160,-95),TEXT("Traveller"));
 Sign(FVector(8890,0,170),NSLOCTEXT("Opening","RoyalMarker","Royal court"));
 }else{
 for(int32 I=0;I<13;++I)Piece(FVector(11100,-470+I*78,50),FVector(16,16,290),Dark);
 Piece(FVector(11100,0,200),FVector(24,980,18),Dark);
 Piece(FVector(10630,-390,-65),FVector(180,75,60),Wood);
 Person(FVector(10820,120,-95),TEXT("Yamen"));
 Sign(FVector(10820,120,165),NSLOCTEXT("Opening","PrisonMarker","Yamen"));
 }
}
FVector ACrossingOpeningGameMode::Objective()const{
 switch(Stage){
 case ECrossingOpeningStage::Farm:return FVector(0,0,0);
 case ECrossingOpeningStage::Canal:return FVector(760,0,0);
 case ECrossingOpeningStage::Desert:return FVector(4700,-100,0);
 case ECrossingOpeningStage::CityEntry:case ECrossingOpeningStage::Arrest:return FVector(6170,0,0);
 case ECrossingOpeningStage::Prison:return FVector(10820,120,0);
 case ECrossingOpeningStage::King:return FVector(8890,0,0);
 default:return FVector::ZeroVector;
 }
}
bool ACrossingOpeningGameMode::GetObjectiveMarker(FVector& WorldPosition)const{
 if(!bBuilt||bOpeningMenu)return false;
 switch(Stage){
 case ECrossingOpeningStage::Farm:case ECrossingOpeningStage::Canal:
  WorldPosition=Origin+FVector(1035,0,170);return true;
 case ECrossingOpeningStage::Desert:case ECrossingOpeningStage::CityEntry:case ECrossingOpeningStage::Arrest:case ECrossingOpeningStage::Prison:case ECrossingOpeningStage::King:
  WorldPosition=Origin+Objective()+FVector(0,0,200);return true;
 default:return false;
 }
}
float ACrossingOpeningGameMode::GetObjectiveDistance()const{
 const auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 return Pawn?static_cast<float>(FVector::Dist2D(Pawn->GetActorLocation(),Origin+Objective())):MAX_flt;
}
bool ACrossingOpeningGameMode::CanChooseOpening()const{
 if(!bBuilt||bOpeningMapOpen||bOpeningSettingsOpen||IsOpeningTraversing()||Arena.active||!CrossingOpeningCinematics::CanAdvance(bOpeningMenu,IsOpeningCinematic(),true))return false;
 switch(Stage){
 case ECrossingOpeningStage::Desert:case ECrossingOpeningStage::CityEntry:case ECrossingOpeningStage::Arrest:case ECrossingOpeningStage::Prison:case ECrossingOpeningStage::King:return GetObjectiveDistance()<=260.f;
 default:return true;
 }
}
bool ACrossingOpeningGameMode::Advance(ECrossingOpeningStage Next,const FVector& Destination){
 if(!MoveTo(Destination,Next))return false;
 ApplyOpeningNeedsTransition(Next);ResetOpeningExplorationSession();ResetOpeningActivities();Stage=Next;PinnedRegion=-1;SaveOpening();BeginOpeningCinematic();return true;
}
bool ACrossingOpeningGameMode::MoveTo(const FVector& Pos,ECrossingOpeningStage TargetStage){
 auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr;
 APawn* Pawn=PC?PC->GetPawn():nullptr;
 if(!Pawn)return false;
 using namespace CrossingOpeningStreaming;
 const auto TargetCell=ForStage(static_cast<int32>(TargetStage));
 const auto Plan=Transition(static_cast<Cell>(LoadedCell),TargetCell);
 if(!Plan.allowed)return false;
 const int32 OldCount=Geometry.Num();
 if(Plan.load&&!BuildCell(static_cast<int32>(TargetCell))){
  DestroyGeometryFrom(OldCount);
  SaveStatus=TEXT("Destination cell unavailable");
  return false;
 }
 if(!Pawn->TeleportTo(Origin+Pos,FRotator::ZeroRotator)){
  if(Plan.load)DestroyGeometryFrom(OldCount);
  return false;
 }
 if(Plan.load){
  StopOpeningVoice();LastVoiceLine=-1;
  if(Plan.unloadAfterMove){
   for(int32 I=0;I<OldCount;++I)if(IsValid(Geometry[I]))Geometry[I]->Destroy();
   Geometry.RemoveAt(0,OldCount);
  }
  LoadedCell=static_cast<int32>(TargetCell);
 }
 if(auto* C=Cast<ACharacter>(Pawn))C->GetCharacterMovement()->StopMovementImmediately();
 PC->SetControlRotation(FRotator(-8,0,0));
 if(PC->PlayerCameraManager)PC->PlayerCameraManager->StartCameraFade(1,0,.5f,FLinearColor::Black,false,false);
 return true;
}
FString ACrossingOpeningGameMode::GetOpeningChoiceLabel(int32 Index)const{
 const auto Choice=CrossingOpeningChoicePlan::At(static_cast<int>(Stage),Index);
 return Choice.destination==CrossingOpeningChoicePlan::Invalid?FString():FString(UTF8_TO_TCHAR((bOpeningArabic?Choice.ar:Choice.en)));
}
bool ACrossingOpeningGameMode::ChooseOpening(int32 Index){
 if(!CanChooseOpening()||Index<0||Index>1)return false;
 const int Current=static_cast<int>(Stage);
 if(!CrossingOpeningRelationships::Valid(Current,DialogueMemory))return false;
 const int Node=CrossingOpeningChoicePlan::At(Current,Index).destination;
 if(Node==CrossingOpeningChoicePlan::Restart)return NewOpening();
 if(Node<0||Node!=CrossingOpeningHistory::Next(Current,Index)||!CrossingOpeningRelationships::Valid(Node,DialogueMemory))return false;
 const auto Next=static_cast<ECrossingOpeningStage>(Node);
 if(Current==6||Current==7){
  ApplyOpeningNeedsTransition(Next);ResetOpeningExplorationSession();ResetOpeningActivities();Stage=Next;PinnedRegion=-1;SaveOpening();BeginOpeningCinematic();return true;
 }
 return Advance(Next,OpeningCheckpointPosition(Next));
}
namespace {
 void RefreshOpeningNPCs(const TArray<TObjectPtr<AActor>>& Actors,const FVector& Origin,ECrossingOpeningStage Stage,uint8 Memory,uint8 Completed,bool bAbilityActive){
  using namespace CrossingOpeningReactions;
  for(const auto& Actor:Actors){
   auto* NPC=Cast<ACrossingNPC>(Actor.Get());if(!IsValid(NPC))continue;
   const FName Id=NPC->CharacterId;
   const Role R=Id==TEXT("Traveller")?Role::Traveller:Id==TEXT("GuardWest")||Id==TEXT("GuardEast")?Role::Guard:Id==TEXT("King")?Role::King:Id==TEXT("Yamen")?Role::Yamen:Role::Other;
   const bool bPalace=NPC->GetActorLocation().X-Origin.X>7000.f;
   const int S=static_cast<int>(Stage);
   const bool bRecognised=(R==Role::Guard&&CrossingOpeningAbilities::GuardRecognition(S,Completed,bAbilityActive))||
    (R==Role::King&&CrossingOpeningHistory::CourtRecognition(S,Memory,Completed))||
    (R==Role::Yamen&&CrossingOpeningHistory::YamenPrepared(S,Memory,Completed));
   const auto M=bRecognised?Mood::Trusted:Reaction(R,S,Memory,bPalace);
   const float Shift=R==Role::King?0.f:static_cast<float>(Offset(M))*(Id==TEXT("GuardWest")?-1.f:1.f);
   NPC->SetOpeningReaction(static_cast<uint8>(M),Shift);
  }
 }
}
void ACrossingOpeningGameMode::SaveOpening(){
 RefreshOpeningEnvironment();
 RefreshOpeningNPCs(Geometry,Origin,Stage,DialogueMemory,CompletedChallenges,IsOpeningAbilityActive());
 const bool bSaved=WriteOpeningCheckpoint(Stage,DialogueMemory,GetOpeningMinute(),CompletedChallenges,Energy,Needs,Inventory,Environment);
 if(bSaved)bCheckpointAvailable=true;
 SaveStatus=bSaved?TEXT("Checkpoint saved"):TEXT("Checkpoint write failed");
 if(!bSaved)UE_LOG(LogTemp,Warning,TEXT("Opening checkpoint write failed"));
}
bool ACrossingOpeningGameMode::HasOpeningCheckpoint()const{
 return bCheckpointAvailable;
}
bool ACrossingOpeningGameMode::ContinueOpening(){
 ECrossingOpeningStage Saved=ECrossingOpeningStage::Farm;uint8 SavedMemory=0,SavedCompleted=0;int32 SavedMinute=480,SavedEnergy=100;
 CrossingOpeningNeeds::State SavedNeeds;CrossingOpeningInventory::State SavedInventory;CrossingOpeningEnvironment::State SavedEnvironment;
 if(!bBuilt||!ReadOpeningCheckpoint(Saved,SavedMemory,SavedMinute,SavedCompleted,SavedEnergy,SavedNeeds,SavedInventory,SavedEnvironment)||!MoveTo(OpeningCheckpointPosition(Saved),Saved)){
  SaveStatus=TEXT("No valid checkpoint or restore failed");return false;
 }
 CloseOpeningSettings();CloseOpeningMap();PinnedRegion=-1;FinishOpeningCinematic(false);StopOpeningVoice();LastVoiceLine=-1;
 ResetOpeningActivities();CompletedChallenges=SavedCompleted;Energy=SavedEnergy;Needs=SavedNeeds;Inventory=SavedInventory;Environment=SavedEnvironment;ResetOpeningExplorationSession();RefreshOpeningEnvironment();
 Stage=Saved;DialogueMemory=SavedMemory;WorldMinute=SavedMinute;LastLightingMinute=-1;UpdateOpeningLighting();
 if(bOpeningMenu){
  bOpeningMenu=false;
  if(auto* PC=GetWorld()->GetFirstPlayerController()){PC->SetIgnoreMoveInput(false);PC->SetIgnoreLookInput(false);}
 }
 RefreshOpeningNPCs(Geometry,Origin,Stage,DialogueMemory,CompletedChallenges,IsOpeningAbilityActive());
 SaveStatus=TEXT("Checkpoint restored");return true;
}
bool ACrossingOpeningGameMode::NewOpening(){
 if(!bBuilt||!MoveTo(FVector::ZeroVector,ECrossingOpeningStage::Farm)){SaveStatus=TEXT("New game failed");return false;}
 CloseOpeningSettings();CloseOpeningMap();PinnedRegion=-1;FinishOpeningCinematic(false);StopOpeningVoice();LastVoiceLine=-1;
 ResetOpeningActivities();CompletedChallenges=0;Energy=100;Needs=CrossingOpeningNeeds::State{};Inventory=CrossingOpeningInventory::State{};Environment=CrossingOpeningEnvironment::State{};ResetOpeningExplorationSession();RefreshOpeningEnvironment();
 Stage=ECrossingOpeningStage::Farm;DialogueMemory=0;WorldMinute=CrossingOpeningClock::StartMinute;LastLightingMinute=-1;UpdateOpeningLighting();
 if(bOpeningMenu){
  bOpeningMenu=false;
  if(auto* PC=GetWorld()->GetFirstPlayerController()){PC->SetIgnoreMoveInput(false);PC->SetIgnoreLookInput(false);}
 }
 SaveOpening();BeginOpeningCinematic();return true;
}
FString ACrossingOpeningGameMode::GetOptionalDialogueLabel()const{
 if(bOpeningMenu)return FString();
 switch(NextOptional(static_cast<int>(Stage),DialogueMemory)){
 case TravellerQuestion:return bOpeningArabic?FString(UTF8_TO_TCHAR("اسأل المسافر عن المدينة")):FString(TEXT("Ask the traveller about the city"));
 case YamenQuestion:return bOpeningArabic?FString(UTF8_TO_TCHAR("اسأل يمن لماذا يريد الرحيل")):FString(TEXT("Ask Yamen why he wants to leave"));
 case CityIntroduction:return bOpeningArabic?FString(UTF8_TO_TCHAR("اطلب تقديمك شخصيًا")):FString(TEXT("Ask for a personal introduction"));
 case YamenPromise:return bOpeningArabic?FString(UTF8_TO_TCHAR("عِد يمن بأن تستمع إليه")):FString(TEXT("Promise to hear Yamen out"));
 default:break;
 }
 return FString();
}
bool ACrossingOpeningGameMode::ChooseOptionalDialogue(){
 if(!CanChooseOpening()||GetOptionalDialogueLabel().IsEmpty())return false;
 const unsigned Flag=NextOptional(static_cast<int>(Stage),DialogueMemory);
 if(!Flag||!Valid(static_cast<int>(Stage),DialogueMemory|Flag))return false;
 DialogueMemory=static_cast<uint8>(DialogueMemory|Flag);
 if(Flag==YamenPromise)CrossingOpeningNeeds::Enter(Needs,6,DialogueMemory);
 SaveOpening();return true;
}
FString ACrossingOpeningGameMode::GetOpeningRelationshipText()const{
 const int S=static_cast<int>(Stage);
 return FString::Printf(TEXT("Traveller trust: %d | Yamen trust: %d | Reputation: %d"),TravellerTrust(S,DialogueMemory),YamenTrust(S,DialogueMemory),Reputation(S,DialogueMemory));
}
FString ACrossingOpeningGameMode::GetOpeningQuestText()const{
 using namespace CrossingOpeningQuests;
 const int S=static_cast<int>(Stage);
 if(bOpeningMenu)return FString();
 if(CrossingOpeningChoicePlan::Finished(S))return bOpeningArabic?FString(UTF8_TO_TCHAR("انتهت رحلة العودة للمنزل")):FString(TEXT("Main quest: home ending reached"));
 if(CrossingOpeningChoicePlan::Pending(S))return bOpeningArabic?FString(UTF8_TO_TCHAR("نهاية المسار التجريبي - الاستكمال لاحقًا")):FString(TEXT("Demo endpoint: continuation pending"));
 const TCHAR* Main=TEXT("Explore the farm");
 switch(Stage){
 case ECrossingOpeningStage::Canal:Main=TEXT("Investigate the crossing");break;
 case ECrossingOpeningStage::Desert:Main=TEXT("Meet the traveller");break;
 case ECrossingOpeningStage::CityEntry:Main=TEXT("Enter the city");break;
 case ECrossingOpeningStage::Arrest:Main=TEXT("Respond to the guards");break;
 case ECrossingOpeningStage::Prison:Main=TEXT("Speak with Yamen");break;
 case ECrossingOpeningStage::King:Main=TEXT("Decide the king's fate");break;
 default:break;
 }
 const unsigned Flags[]={TravellerQuestion,CityIntroduction,YamenQuestion,YamenPromise};
 int Done=0,Active=0,Missed=0;
 for(unsigned Flag:Flags){
  switch(OptionalStatus(S,DialogueMemory,Flag)){
  case Status::Done:++Done;break;
  case Status::Active:++Active;break;
  case Status::Missed:++Missed;break;
  default:break;
  }
 }
 return FString::Printf(TEXT("Quest: %s | Side: %d done / %d open / %d missed"),Main,Done,Active,Missed);
}
FString ACrossingOpeningGameMode::GetOpeningEventText()const{
 using namespace CrossingOpeningQuests;
 if(bOpeningMenu)return FString();
 switch(CurrentEvent(static_cast<int>(Stage),DialogueMemory)){
 case Event::CityWelcome:return CrossingOpeningClock::Night(GetOpeningMinute())?TEXT("Event: night watch receives the traveller"):TEXT("Event: the traveller vouches for you");
 case Event::PersonalWelcome:return CrossingOpeningClock::Night(GetOpeningMinute())?TEXT("Event: personal introduction to the night watch"):TEXT("Event: personal introduction earned");
 case Event::Arrest:return TEXT("Event: guards detain Khaled");
 case Event::YamenMeeting:return TEXT("Event: Yamen approaches");
 case Event::YamenTrust:return TEXT("Event: Yamen confides in Khaled");
 case Event::CourtAudience:return CrossingOpeningHistory::CourtRecognition(static_cast<int>(Stage),DialogueMemory,CompletedChallenges)?TEXT("Event: earlier introduction and city trial earn a warm audience"):TEXT("Event: royal audience");
 case Event::RoyalRecognition:return CrossingOpeningHistory::CourtRecognition(static_cast<int>(Stage),DialogueMemory,CompletedChallenges)?TEXT("Event: court remembers your earlier preparation"):TEXT("Event: recognition at court");
 default:return CrossingOpeningHistory::YamenPrepared(static_cast<int>(Stage),DialogueMemory,CompletedChallenges)?TEXT("Event: Yamen remembers your promise and preparation"):FString();
 }
}
FString ACrossingOpeningGameMode::GetOpeningMemoryText()const{
 switch(Stage){
 case ECrossingOpeningStage::Desert:if(DialogueMemory&TravellerQuestion)return TEXT("Traveller: I know people beyond the city gate.");break;
 case ECrossingOpeningStage::CityEntry:if(DialogueMemory&CityIntroduction)return TEXT("Traveller: I will introduce you personally.");if(DialogueMemory&TravellerQuestion)return TEXT("Khaled remembers the traveller's city connections.");break;
 case ECrossingOpeningStage::King:if(DialogueMemory&CityIntroduction)return TEXT("Khaled recalls the personal introduction.");if(DialogueMemory&TravellerQuestion)return TEXT("Khaled remembers how the traveller got him inside.");break;
 case ECrossingOpeningStage::Arrest:if(DialogueMemory&TravellerQuestion)return TEXT("Khaled remembers the traveller's city connections.");break;
 case ECrossingOpeningStage::Prison:if(DialogueMemory&YamenPromise)return TEXT("Yamen: Thank you for listening.");if(DialogueMemory&YamenQuestion)return TEXT("Yamen: I want a chance to start again.");break;
 case ECrossingOpeningStage::EscapePending:case ECrossingOpeningStage::StayPending:if(DialogueMemory&YamenPromise)return TEXT("Khaled remembers his promise to listen.");if(DialogueMemory&YamenQuestion)return TEXT("Khaled remembers Yamen's wish for a new beginning.");break;
 default:break;
 }
 return FString();
}
FString ACrossingOpeningGameMode::GetOpeningClockText()const{
 const int32 Minute=GetOpeningMinute(),Local=CrossingOpeningClock::MinuteOfDay(Minute);
 return FString::Printf(TEXT("Day %d | %02d:%02d | %s"),CrossingOpeningClock::Day(Minute),Local/60,Local%60,CrossingOpeningClock::Night(Minute)?TEXT("Night"):TEXT("Day"));
}
FString ACrossingOpeningGameMode::GetOpeningWeatherText()const{
 using namespace CrossingOpeningWeather;
 switch(At(ForStage(static_cast<int>(Stage)),GetOpeningMinute())){
 case Kind::Mist:return TEXT("Mist");
 case Kind::Rain:return TEXT("Rain");
 case Kind::Dust:return TEXT("Dust haze");
 default:return TEXT("Clear");
 }
}
int32 ACrossingOpeningGameMode::GetOpeningRainStreakCount()const{
 using namespace CrossingOpeningWeather;
  if(bOpeningMenu)return 0;
 const int32 Requested=RainStreaks(At(ForStage(static_cast<int>(Stage)),GetOpeningMinute()),!bOpeningWeatherEffects);
#if PLATFORM_ANDROID
 return FMath::Min(Requested,bOpeningWeatherEffects?CrossingOpeningStreaming::PlatformProfile(true).rainLimit:10);
#else
 return FMath::Min(Requested,CrossingOpeningStreaming::PlatformProfile(false).rainLimit);
#endif
}
void ACrossingOpeningGameMode::ToggleOpeningWeatherEffects(){
 ChangeOpeningPreference(5,1);
}
void ACrossingOpeningGameMode::UpdateOpeningLighting(){
 const int32 Minute=GetOpeningMinute();
 const int32 StageId=static_cast<int32>(Stage);
 if(Minute==LastLightingMinute&&StageId==LastWeatherStage)return;
 LastLightingMinute=Minute;LastWeatherStage=StageId;
 using namespace CrossingOpeningWeather;
 const Region Area=ForStage(StageId);
 const Kind Weather=At(Area,Minute);
 const float Daylight=static_cast<float>(CrossingOpeningClock::Daylight(Minute));
 const float WeatherLight=static_cast<float>(LightScale(Weather));
 const auto Lighting=CrossingOpeningPresentationPolicy::Light(Area==Region::Indoors,Daylight,WeatherLight);
 if(IsValid(OpeningFog)){
  auto* Fog=OpeningFog->GetComponent();
  Fog->SetFogDensity(Area==Region::Indoors?0.f:static_cast<float>(CrossingOpeningWeather::Fog(Weather)));
  Fog->SetFogInscatteringColor(Weather==Kind::Dust?FLinearColor(.58f,.42f,.25f):FLinearColor(.55f,.63f,.72f));
 }
 if(IsValid(OpeningSun)){
  OpeningSun->SetActorRotation(FRotator(-20.f-45.f*Daylight,-30.f,0.f));
  OpeningSun->GetLightComponent()->SetIntensity(Lighting.sun);
  const bool bDesert=Area==Region::Desert;
  OpeningSun->GetLightComponent()->SetLightColor(bDesert?FLinearColor(.46f+.54f*Daylight,.46f+.34f*Daylight,.78f-.19f*Daylight):FLinearColor(.35f+.65f*Daylight,.48f+.41f*Daylight,.85f-.11f*Daylight));
 }
 if(IsValid(OpeningSky))OpeningSky->GetLightComponent()->SetIntensity(Lighting.sky);
}
namespace {
 FName OpeningBedKey(CrossingOpeningAudio::Bed B){
  using CrossingOpeningAudio::Bed;
  switch(B){
  case Bed::FarmDay:return TEXT("FarmDay");case Bed::FarmNight:return TEXT("FarmNight");
  case Bed::Canal:return TEXT("Canal");case Bed::DesertWind:return TEXT("DesertWind");
  case Bed::CityDay:return TEXT("CityDay");case Bed::CityNight:return TEXT("CityNight");
  case Bed::Interior:return TEXT("Interior");default:return NAME_None;
  }
 }
 FName OpeningWeatherKey(CrossingOpeningAudio::Weather W){
  using CrossingOpeningAudio::Weather;
  return W==Weather::Rain?FName(TEXT("Rain")):W==Weather::Wind?FName(TEXT("Wind")):NAME_None;
 }
 FName OpeningScoreKey(CrossingOpeningAudio::Score S){
  using CrossingOpeningAudio::Score;
  switch(S){
  case Score::Exploration:return TEXT("Exploration");case Score::Mystery:return TEXT("Mystery");
  case Score::Tension:return TEXT("Tension");case Score::Trust:return TEXT("Trust");
  case Score::Royal:return TEXT("Royal");default:return NAME_None;
  }
 }
}
void ACrossingOpeningGameMode::SetOpeningAudioChannel(int32 Channel,FName Key,float Gain){
 if(OpeningAudioKeys[Channel]==Key)return;
 OpeningAudioKeys[Channel]=Key;
 if(IsValid(OpeningAudioOutgoing[Channel]))OpeningAudioOutgoing[Channel]->Stop();
 OpeningAudioOutgoing[Channel]=OpeningAudioCurrent[Channel];
 if(IsValid(OpeningAudioOutgoing[Channel]))OpeningAudioOutgoing[Channel]->FadeOut(.65f,0.f);
 OpeningAudioCurrent[Channel]=nullptr;
 if(Key.IsNone())return;
 USoundBase* Sound=nullptr;
 if(const auto* Override=OpeningAudioOverrides.Find(Key))Sound=Override->LoadSynchronous();
 else {
  const FString Path=FString::Printf(TEXT("/Game/Generated/Audio/Opening/%s.%s"),*Key.ToString(),*Key.ToString());
  Sound=LoadObject<USoundBase>(nullptr,*Path, nullptr, LOAD_NoWarn);
 }
 if(!Sound){
  if(!MissingOpeningAudio.Contains(Key)){MissingOpeningAudio.Add(Key);UE_LOG(LogTemp,Warning,TEXT("Opening audio asset missing: %s"),*Key.ToString());}
  return;
 }
 auto* Audio=UGameplayStatics::CreateSound2D(this,Sound,CrossingOpeningSettings::Volume(Preferences),1.f,0.f,nullptr,false,true);
 if(!IsValid(Audio))return;
 OpeningAudioCurrent[Channel]=Audio;
 Audio->FadeIn(.65f,Gain);
}
void ACrossingOpeningGameMode::UpdateOpeningAudio(){
 if(OpeningAudioKeys.Num()!=3){
  OpeningAudioKeys.SetNum(3);OpeningAudioCurrent.SetNum(3);OpeningAudioOutgoing.SetNum(3);
 }
 const auto Mix=CrossingOpeningAudio::Select(static_cast<int>(Stage),GetOpeningMinute(),DialogueMemory,bOpeningMenu||!bOpeningAudioEnabled);
 SetOpeningAudioChannel(0,OpeningBedKey(Mix.bed),CrossingOpeningAudio::Gain(Mix.bed));
 SetOpeningAudioChannel(1,OpeningWeatherKey(Mix.weather),CrossingOpeningAudio::Gain(Mix.weather));
 SetOpeningAudioChannel(2,OpeningScoreKey(Mix.score),CrossingOpeningAudio::Gain(Mix.score));
}
void ACrossingOpeningGameMode::ToggleOpeningAudio(){
 ChangeOpeningPreference(6,1);
}
FString ACrossingOpeningGameMode::GetOpeningAudioText()const{
 if(!bOpeningAudioEnabled)return TEXT("Audio: muted");
 if(OpeningAudioKeys.Num()!=3)return TEXT("Audio: starting");
 int32 Active=0,Requested=0;
 for(int32 I=0;I<3;++I){
  if(!OpeningAudioKeys[I].IsNone())++Requested;
  if(IsValid(OpeningAudioCurrent[I])&&OpeningAudioCurrent[I]->IsPlaying())++Active;
 }
 return FString::Printf(TEXT("Audio: %d/%d layers playing"),Active,Requested);
}
FString ACrossingOpeningGameMode::GetOpeningSubtitle()const{
 const int Index=CrossingOpeningDialogue::Select(static_cast<int>(Stage),DialogueMemory);
 if(bOpeningMenu||Index<0)return FString();
 const auto& Line=CrossingOpeningDialogue::Lines[Index];
 return UTF8_TO_TCHAR((bOpeningArabic?Line.ar:Line.en));
}
void ACrossingOpeningGameMode::StopOpeningVoice(){
 if(IsValid(OpeningVoice))OpeningVoice->Stop();
 OpeningVoice=nullptr;
 if(IsValid(OpeningVoiceSpeaker)&&OpeningVoiceSpeaker->Body){
  auto* Mesh=OpeningVoiceSpeaker->Body->GetSkeletalMeshAsset();
  if(Mesh&&Mesh->FindMorphTarget(TEXT("jawOpen")))OpeningVoiceSpeaker->Body->SetMorphTarget(TEXT("jawOpen"),0.f);
 }
 OpeningVoiceSpeaker=nullptr;VoiceElapsed=0.f;VoiceDuration=0.f;
}
void ACrossingOpeningGameMode::ToggleOpeningLanguage(){
 ChangeOpeningPreference(2,1);
}
void ACrossingOpeningGameMode::ReplayOpeningVoice(){
 StopOpeningVoice();LastVoiceLine=-1;
}
void ACrossingOpeningGameMode::UpdateOpeningVoice(float DeltaSeconds){
 using namespace CrossingOpeningDialogue;
 const int Index=Select(static_cast<int>(Stage),DialogueMemory);
 if(bOpeningMenu||!bOpeningAudioEnabled||Index<0){StopOpeningVoice();LastVoiceLine=-1;return;}
 if(Index!=LastVoiceLine){
  StopOpeningVoice();
  if(!CanChooseOpening()&&!IsOpeningCinematic())return;
  LastVoiceLine=Index;
  const auto& Line=Lines[Index];
  const FString Name=FString::Printf(TEXT("Voice_%s_%s"),bOpeningArabic?TEXT("AR"):TEXT("EN"),UTF8_TO_TCHAR(Line.key));
  const FName Key(*Name);
  USoundBase* Sound=nullptr;
  if(const auto* Override=OpeningAudioOverrides.Find(Key))Sound=Override->LoadSynchronous();
  else {
   const FString Path=FString::Printf(TEXT("/Game/Generated/Audio/Opening/Voice/%s.%s"),*Name,*Name);
   Sound=LoadObject<USoundBase>(nullptr,*Path,nullptr,LOAD_NoWarn);
  }
  if(!Sound){
   if(!MissingOpeningAudio.Contains(Key)){MissingOpeningAudio.Add(Key);UE_LOG(LogTemp,Warning,TEXT("Opening voice asset missing: %s"),*Name);}
   return;
  }
  OpeningVoice=UGameplayStatics::CreateSound2D(this,Sound,.8f*CrossingOpeningSettings::Volume(Preferences),1.f,0.f,nullptr,false,true);
  if(!IsValid(OpeningVoice))return;
  const float Duration=Sound->GetDuration();
  VoiceDuration=FMath::IsFinite(Duration)&&Duration>0.f&&Duration<=300.f?Duration:Line.seconds;
  const FName Speaker(UTF8_TO_TCHAR(Line.speaker));
  const auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
  double Best=FMath::Square(1000.0);
  if(Pawn)for(const auto& Actor:Geometry){
   auto* NPC=Cast<ACrossingNPC>(Actor.Get());
   if(!IsValid(NPC)||NPC->CharacterId!=Speaker)continue;
   const double Distance=FVector::DistSquared2D(NPC->GetActorLocation(),Pawn->GetActorLocation());
   if(Distance<Best){Best=Distance;OpeningVoiceSpeaker=NPC;}
  }
  OpeningVoice->Play();
  return;
 }
 if(!IsValid(OpeningVoice))return;
 VoiceElapsed+=FMath::Max(0.f,DeltaSeconds);
 if(!OpeningVoice->IsPlaying()||VoiceElapsed>=VoiceDuration){StopOpeningVoice();return;}
 if(IsValid(OpeningVoiceSpeaker)&&OpeningVoiceSpeaker->Body){
  auto* Body=OpeningVoiceSpeaker->Body.Get();
  auto* Mesh=Body->GetSkeletalMeshAsset();
  if(Mesh&&Mesh->FindMorphTarget(TEXT("jawOpen")))Body->SetMorphTarget(TEXT("jawOpen"),Jaw(VoiceElapsed,VoiceDuration,true));
 }
}
float ACrossingOpeningGameMode::GetOpeningCinematicProgress()const{
 return CrossingOpeningCinematics::Progress(CinematicElapsed,CinematicDuration);
}
void ACrossingOpeningGameMode::BeginOpeningCinematic(){
 CloseOpeningMap();
 using namespace CrossingOpeningCinematics;
 FinishOpeningCinematic(false);
 const int Index=static_cast<int>(Stage);
 auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr;
 APawn* Pawn=PC?PC->GetPawn():nullptr;
 if(!Pawn||!ValidStage(Index)||bOpeningMenu)return;
 if(!IsValid(OpeningCinematicCamera)){
  FActorSpawnParameters Params;Params.Owner=this;Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
  OpeningCinematicCamera=GetWorld()->SpawnActor<ACameraActor>(Pawn->GetActorLocation(),FRotator::ZeroRotator,Params);
 }
 if(!IsValid(OpeningCinematicCamera))return;
 if(auto* Camera=OpeningCinematicCamera->GetCameraComponent())Camera->SetFieldOfView(70.f);
 CinematicController=PC;CinematicElapsed=0.f;CinematicDuration=Shots[Index].seconds;
 if(auto* Character=Cast<ACharacter>(Pawn)){Character->StopJumping();Character->GetCharacterMovement()->StopMovementImmediately();}
 PC->SetIgnoreMoveInput(true);PC->SetIgnoreLookInput(true);
 UpdateOpeningCinematic(0.f);
 if(IsOpeningCinematic())PC->SetViewTargetWithBlend(OpeningCinematicCamera.Get(),.20f);
}
void ACrossingOpeningGameMode::UpdateOpeningCinematic(float DeltaSeconds){
 using namespace CrossingOpeningCinematics;
 if(!IsOpeningCinematic())return;
 auto* PC=CinematicController.Get();APawn* Pawn=PC?PC->GetPawn():nullptr;
 const int Index=static_cast<int>(Stage);
 if(!Pawn||!IsValid(OpeningCinematicCamera)||!ValidStage(Index)){FinishOpeningCinematic(false);return;}
 CinematicElapsed+=CrossingOpeningFrameSample::SafeDelta(DeltaSeconds);
 if(Finished(CinematicElapsed,CinematicDuration)){FinishOpeningCinematic(true);return;}
 const auto& Shot=Shots[Index];
 const float P=GetOpeningCinematicProgress();
 const FVector Focus=Pawn->GetActorLocation()+FVector(0,0,45);
 const FVector Desired=Focus+FVector(-Blend(Shot.startBack,Shot.endBack,P),Blend(Shot.startSide,Shot.endSide,P),Shot.height);
 FCollisionQueryParams Query(SCENE_QUERY_STAT(OpeningCinematicCamera),false,Pawn);
 Query.AddIgnoredActor(OpeningCinematicCamera.Get());
 FHitResult Hit;
 const bool bBlocked=GetWorld()->SweepSingleByChannel(Hit,Focus,Desired,FQuat::Identity,ECC_Camera,FCollisionShape::MakeSphere(12.f),Query);
 const FVector Position=bBlocked?Hit.Location:Desired;
 if((bBlocked&&Hit.bStartPenetrating)||FVector::DistSquared(Position,Focus)<FMath::Square(60.0)){FinishOpeningCinematic(false);return;}
 OpeningCinematicCamera->SetActorLocationAndRotation(Position,(Focus-Position).Rotation());
}
void ACrossingOpeningGameMode::FinishOpeningCinematic(bool bBlend){
 if(!IsOpeningCinematic())return;
 CinematicDuration=0.f;CinematicElapsed=0.f;
 if(auto* PC=CinematicController.Get()){
  PC->SetIgnoreMoveInput(false);PC->SetIgnoreLookInput(false);
  if(APawn* Pawn=PC->GetPawn())PC->SetViewTargetWithBlend(Pawn,bBlend?.25f:0.f);
 }
 CinematicController.Reset();
}
void ACrossingOpeningGameMode::SkipOpeningCinematic(){FinishOpeningCinematic(true);}
void ACrossingOpeningGameMode::EndPlay(const EEndPlayReason::Type EndPlayReason){
 ResetOpeningAction();CloseOpeningSettings();CloseOpeningMap();FinishOpeningCinematic(false);
 if(IsValid(OpeningCinematicCamera))OpeningCinematicCamera->Destroy();
 StopOpeningVoice();
 for(auto& Audio:OpeningAudioCurrent)if(IsValid(Audio))Audio->Stop();
 for(auto& Audio:OpeningAudioOutgoing)if(IsValid(Audio))Audio->Stop();
 Super::EndPlay(EndPlayReason);
}
FString ACrossingOpeningGameMode::GetOpeningStreamingText()const{
 return FString::Printf(TEXT("Cell: %d | Actors: %d | RAM: %llu MB | Tick FPS: %.1f | Worst: %.1f ms | Slow: %.0f%%"),LoadedCell+1,Geometry.Num(),static_cast<unsigned long long>(OpeningProcessRamMB),OpeningTickFPS,OpeningWorstFrameMs,OpeningSlowFramePercent);
}
void ACrossingOpeningGameMode::ApplyOpeningNeedsTransition(ECrossingOpeningStage Next){
 const int From=CrossingOpeningNeeds::Dimension(static_cast<int>(Stage)),To=CrossingOpeningNeeds::Dimension(static_cast<int>(Next));
 CrossingOpeningNeeds::Cross(Needs,From,To);
 CrossingOpeningNeeds::Enter(Needs,static_cast<int>(Next),DialogueMemory);
}
void ACrossingOpeningGameMode::ToggleOpeningNeeds(){
 if(IsOpeningNeedsOpen()){CloseOpeningMap();return;}
 if(!bOpeningMapOpen)ToggleOpeningMap();
 if(bOpeningMapOpen){bOpeningInventoryView=false;bTrainingBattle=false;bOpeningHistoryView=false;bOpeningNeedsView=true;}
}
bool ACrossingOpeningGameMode::DrinkOpeningWater(){
 if((!IsOpeningNeedsOpen()&&!IsOpeningInventoryOpen())||!CrossingOpeningInventory::Has(Inventory,CrossingOpeningInventory::Water)||!CrossingOpeningNeeds::Drink(Needs,static_cast<int>(Stage)))return false;
 CrossingOpeningInventory::Consume(Inventory,CrossingOpeningInventory::Water);SaveOpening();return true;
}
bool ACrossingOpeningGameMode::RestOpening(){
 if(!IsOpeningNeedsOpen()||!CrossingOpeningNeeds::Rest(Needs))return false;
 SaveOpening();return true;
}
float ACrossingOpeningGameMode::GetOpeningNeedRatio(int32 Index)const{
 switch(Index){case 0:return Needs.hunger/100.f;case 1:return Needs.fatigue/100.f;case 2:return Needs.stress/100.f;case 3:return Needs.restroom/100.f;default:return 0.f;}
}
FString ACrossingOpeningGameMode::GetOpeningNeedsText()const{
 if(Needs.due)return FString::Printf(TEXT("Crossings: %d | Water consequence pending: %d crossing(s)"),Needs.crossings,Needs.due-Needs.crossings);
 return FString::Printf(TEXT("Crossings: %d | No pending water consequence"),Needs.crossings);
}
void ACrossingOpeningGameMode::ResetOpeningExplorationSession(){
 bTrainingBattle=false;TrainingBattle={};ParkourProgress={};ResetOpeningAction();EnvironmentFeedback.Empty();EnvironmentFeedbackRemaining=0.f;
}
void ACrossingOpeningGameMode::ToggleOpeningInventory(){
 if(IsOpeningInventoryOpen()){CloseOpeningMap();return;}
 if(!bOpeningMapOpen)ToggleOpeningMap();
 if(bOpeningMapOpen){bOpeningHistoryView=false;bOpeningNeedsView=false;bOpeningInventoryView=true;}
}
bool ACrossingOpeningGameMode::UseOpeningItem(int32 Index){
 using namespace CrossingOpeningInventory;
 if(!IsOpeningInventoryOpen())return false;
 if(Index==0)return DrinkOpeningWater();
 const unsigned Item=Index==1?Bread:Index==3?Ration:0u;
 if(!Item||Needs.hunger==0||!Consume(Inventory,Item))return false;
 Needs.hunger=CrossingOpeningNeeds::Clamp(Needs.hunger-(Item==Bread?25:40));SaveOpening();return true;
}
FString ACrossingOpeningGameMode::GetOpeningItemText(int32 Index)const{
 using namespace CrossingOpeningInventory;
 const TCHAR* Names[]={TEXT("Water"),TEXT("Bread"),TEXT("Phone"),TEXT("Ration"),TEXT("City token"),TEXT("Prison note"),TEXT("Training medal"),TEXT("Parkour badge")};
 if(Index<0||Index>=8)return FString();
 const unsigned Bit=1u<<Index;
 return FString::Printf(TEXT("%s | %s"),Names[Index],Has(Inventory,Bit)?TEXT("Owned"):(Inventory.spent&Bit)?TEXT("Used"):TEXT("Not acquired"));
}
void ACrossingOpeningGameMode::OpeningBattleAction(bool bGuard){
 using namespace CrossingOpeningInventory;
 if(!IsOpeningInventoryOpen()||Has(Inventory,Medal))return;
 if(!bTrainingBattle){TrainingBattle={};bTrainingBattle=true;}
 if(!Turn(TrainingBattle,bGuard))return;
 if(Won(TrainingBattle)){Inventory.owned|=Medal;bTrainingBattle=false;SaveOpening();}
 else if(Finished(TrainingBattle))bTrainingBattle=false;
}
FString ACrossingOpeningGameMode::GetOpeningBattleText()const{
 using namespace CrossingOpeningInventory;
 if(Has(Inventory,Medal))return TEXT("Training won | Medal acquired");
 if(!bTrainingBattle)return TEXT("Training battle | Attack or Guard to start/retry");
 return FString::Printf(TEXT("HP %d | Opponent %d | Turn %d/12 | %s"),FMath::Max(0,TrainingBattle.player),FMath::Max(0,TrainingBattle.opponent),TrainingBattle.round+1,HeavyNext(TrainingBattle)?TEXT("Heavy attack incoming"):TEXT("Normal turn"));
}
FString ACrossingOpeningGameMode::GetOpeningExplorationText()const{
 int Found=0;for(int I=0;I<5;++I)if(Inventory.found&(1u<<I))++Found;
 const int Secrets=((Inventory.found&32u)?1:0)+((Inventory.found&64u)?1:0);
 return FString::Printf(TEXT("Landmarks %d/5 | Secrets %d/2 | Parkour %d/3"),Found,Secrets,CrossingOpeningInventory::Has(Inventory,CrossingOpeningInventory::ParkourBadge)?3:ParkourProgress.next);
}
void ACrossingOpeningGameMode::RefreshOpeningArenaTarget(){
 if(ArenaTarget.IsValid())return;
 for(const auto& Actor:Geometry)if(IsValid(Actor)&&Actor->ActorHasTag(TEXT("OpeningArenaTarget"))){ArenaTarget=Actor.Get();return;}
}
void ACrossingOpeningGameMode::StopOpeningTraversal(){
 if(!IsOpeningTraversing())return;
 TraversalSeconds=0.f;TraversalElapsed=0.f;
 if(auto* Character=UGameplayStatics::GetPlayerCharacter(this,0)){
  auto* Movement=Character->GetCharacterMovement();
  if(Movement&&Movement->MovementMode==MOVE_Flying){Movement->StopMovementImmediately();Movement->SetMovementMode(MOVE_Falling);}
 }
}
void ACrossingOpeningGameMode::ResetOpeningAction(){
 StopOpeningTraversal();Arena={};OrbDriftTime=0.f;OrbRecoil=0.f;PlayerCast=0.f;PlayerReaction=0.f;
 if(ArenaTarget.IsValid())ArenaTarget->SetActorScale3D(FVector(.85));
 ArenaTarget.Reset();
}
bool ACrossingOpeningGameMode::StartOpeningArena(){
 if(!CanUseOpeningActivities()||Stage!=ECrossingOpeningStage::Desert||Arena.active)return false;
 RefreshOpeningArenaTarget();
 const auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 if(!Pawn||!ArenaTarget.IsValid()||FVector::Dist2D(Pawn->GetActorLocation(),Origin+FVector(4250,500,0))>350.f)return false;
 Arena={};Arena.active=true;OrbDriftTime=0.f;OrbRecoil=0.f;PlayerCast=0.f;PlayerReaction=0.f;return true;
}
bool ACrossingOpeningGameMode::OpeningArenaAttack(){
 if(!CanUseOpeningActivities()||!Arena.active)return false;
 auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 if(!Pawn||!ArenaTarget.IsValid())return false;
 if(!CrossingOpeningAction::Attack(Arena,FVector::Dist(Pawn->GetActorLocation(),ArenaTarget->GetActorLocation())<=240.f))return false;
 PlayerCast=.3f;OrbRecoil=.22f;
 if(CrossingOpeningAction::Won(Arena)){
  if(ArenaTarget.IsValid())ArenaTarget->SetActorScale3D(FVector(.66));
  Inventory.owned|=CrossingOpeningInventory::Medal;SaveOpening();
 }
 return true;
}
bool ACrossingOpeningGameMode::OpeningArenaGuard(){
 return CanUseOpeningActivities()&&CrossingOpeningAction::Guard(Arena);
}
bool ACrossingOpeningGameMode::OpeningArenaDodge(){
 auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 if(!CanUseOpeningActivities()||!Pawn||!CrossingOpeningAction::Dodge(Arena))return false;
 FHitResult Hit;Pawn->SetActorLocation(Pawn->GetActorLocation()+Pawn->GetActorRightVector()*100.f,true,&Hit);
 return true;
}
bool ACrossingOpeningGameMode::StartOpeningTraversal(){
 if(!CanUseOpeningActivities()||(Stage!=ECrossingOpeningStage::Farm&&Stage!=ECrossingOpeningStage::Canal)||Arena.active)return false;
 auto* Character=UGameplayStatics::GetPlayerCharacter(this,0);
 if(!Character||!Character->GetCharacterMovement()->IsMovingOnGround())return false;
 const FVector P=Character->GetActorLocation()-Origin;
 const bool bClimb=FVector::Dist2D(P,FVector(-850,-420,0))<=65.f;
 const bool bVault=FVector::Dist2D(P,FVector(-560,420,0))<=65.f;
 if(!bClimb&&!bVault)return false;
 bTraversalClimb=bClimb;TraversalStart=Character->GetActorLocation();
 const float Half=Character->GetCapsuleComponent()->GetScaledCapsuleHalfHeight();
 TraversalEnd=bClimb?Origin+FVector(-640,-420,65.f+Half+3.f):FVector(Origin.X-240,Origin.Y+420,TraversalStart.Z);
 TraversalElapsed=0.f;TraversalSeconds=bClimb?1.4f:1.f;
 Character->StopJumping();Character->GetCharacterMovement()->StopMovementImmediately();
 Character->GetCharacterMovement()->SetMovementMode(MOVE_Flying);return true;
}
void ACrossingOpeningGameMode::UpdateOpeningAction(float DeltaSeconds){
 using namespace CrossingOpeningAction;
 if(IsOpeningTraversing()){
  auto* Character=UGameplayStatics::GetPlayerCharacter(this,0);
  if(!Character||bOpeningMenu||bOpeningMapOpen||bOpeningSettingsOpen||IsOpeningCinematic()){StopOpeningTraversal();return;}
  TraversalElapsed=FMath::Min(TraversalSeconds,TraversalElapsed+FMath::Clamp(DeltaSeconds,0.f,.05f));
  const float T=TraversalElapsed/TraversalSeconds;
  const auto Path=CrossingOpeningMotion::Traverse(bTraversalClimb,T,bTraversalClimb?FMath::Max(0.f,static_cast<float>(TraversalEnd.Z-TraversalStart.Z)):150.f);
  FVector Desired=FMath::Lerp(TraversalStart,TraversalEnd,Path.horizontal);Desired.Z=TraversalStart.Z+Path.vertical;
  FHitResult Hit;Character->SetActorLocation(Desired,true,&Hit);
  if(Hit.bBlockingHit||T>=1.f)StopOpeningTraversal();
  return;
 }
 if(!CanUseOpeningActivities())return;
 PlayerCast=CrossingOpeningMotion::Decay(PlayerCast,DeltaSeconds);
 PlayerReaction=CrossingOpeningMotion::Decay(PlayerReaction,DeltaSeconds);
 OrbRecoil=CrossingOpeningMotion::Decay(OrbRecoil,DeltaSeconds);
 if(Stage!=ECrossingOpeningStage::Desert)return;
 RefreshOpeningArenaTarget();auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 if(!Arena.active||!Pawn||!ArenaTarget.IsValid())return;
 if(FVector::Dist2D(Pawn->GetActorLocation(),Origin+FVector(4250,500,0))>550.f){ResetOpeningAction();return;}
 const auto Before=CrossingOpeningMotion::Phase(Arena,OrbRecoil);
 OrbDriftTime=FMath::Fmod(OrbDriftTime+FMath::Clamp(DeltaSeconds,0.f,.1f)*1.1f*CrossingOpeningMotion::DriftScale(Before),static_cast<float>(2.f*PI));
 const FVector Target=Origin+FVector(4250,500+FMath::Sin(OrbDriftTime)*90.f,20);
 ArenaTarget->SetActorLocation(Target);
 const int OldHP=Arena.hp;
 CrossingOpeningAction::Tick(Arena,DeltaSeconds,FVector::Dist(Pawn->GetActorLocation(),Target)<=260.f);
 if(Arena.hp<OldHP)PlayerReaction=.32f;
 const auto After=CrossingOpeningMotion::Phase(Arena,OrbRecoil);
 ArenaTarget->SetActorScale3D(FVector(CrossingOpeningMotion::OrbScale(After)));
}
int32 ACrossingOpeningGameMode::GetOpeningMotionState(bool bAirborne,float Vertical,float Speed,bool bSprint,float Landing)const{
 using namespace CrossingOpeningMotion;
 if(bOpeningMenu||bOpeningMapOpen||bOpeningSettingsOpen||IsOpeningCinematic())return static_cast<int32>(Pose::Idle);
 return static_cast<int32>(Select(IsOpeningTraversing(),bTraversalClimb,bAirborne,Vertical,Speed,bSprint,Landing,PlayerCast,Arena.active?Arena.guard:0.f,Arena.active?Arena.dodge:0.f,PlayerReaction));
}
FString ACrossingOpeningGameMode::GetOpeningActionText()const{
 if(IsOpeningTraversing())return bTraversalClimb?TEXT("Climbing..."):TEXT("Vaulting...");
 if(Stage==ECrossingOpeningStage::Farm||Stage==ECrossingOpeningStage::Canal)return TEXT("Parkour: approach climb/vault markers [H/Y]");
 if(Stage!=ECrossingOpeningStage::Desert)return FString();
 if(Arena.active){
  const TCHAR* Labels[]={TEXT("Idle"),TEXT("Drift"),TEXT("Charge"),TEXT("Pulse"),TEXT("Recover"),TEXT("Recoil"),TEXT("Finished")};
  const int32 Phase=static_cast<int32>(CrossingOpeningMotion::Phase(Arena,OrbRecoil));
  return FString::Printf(TEXT("HP %d | Orb %d | %s"),Arena.hp,Arena.target,Labels[Phase]);
 }
 return CrossingOpeningAction::Won(Arena)?TEXT("Arena won. Medal saved."):Arena.hp<=0?TEXT("Arena lost. Start again [B/Y]"):TEXT("Approach practice arena [B/Y]");
}
namespace {
 const FVector EnvironmentPositions[]={FVector(-180,495,-45),FVector(0,495,-45),FVector(180,495,-45),FVector(560,355,-5),FVector(560,535,-60),FVector(5200,650,-20)};
 const TCHAR* EnvironmentNames[]={TEXT("Sun rune"),TEXT("Moon rune"),TEXT("Star rune"),TEXT("Garden door"),TEXT("Supply chest"),TEXT("Desert relic")};
 FName EnvironmentTag(int32 Id){return FName(*FString::Printf(TEXT("OpeningEnvironment%d"),Id));}
}
void ACrossingOpeningGameMode::AddEnvironmentObject(int32 Id,const FVector& Position,const FVector& Size,const FLinearColor& Tint,bool bSolid){
 const int32 Before=Geometry.Num();Piece(Position,Size,Tint,bSolid);
 if(Geometry.Num()>Before)Geometry.Last()->Tags.Add(EnvironmentTag(Id));
}
void ACrossingOpeningGameMode::RefreshOpeningEnvironment(){
 for(const auto& Item:Geometry){
  auto* Actor=Cast<AStaticMeshActor>(Item.Get());if(!IsValid(Actor))continue;
  auto* Mesh=Actor->GetStaticMeshComponent();if(!Mesh)continue;
  for(int32 I=0;I<7;++I){
   if(!Actor->ActorHasTag(EnvironmentTag(I)))continue;
   if(I<3){Actor->SetActorScale3D(FVector(.65,.65,static_cast<unsigned>(I)<Environment.progress?.65:1.));}
   else if(I==3){
    const FVector Position=Origin+EnvironmentPositions[I]+FVector(0,0,Environment.door?210.f:0.f);
    if(!Actor->GetActorLocation().Equals(Position,.1f))Actor->SetActorLocation(Position);
    const auto Collision=Environment.door?ECollisionEnabled::NoCollision:ECollisionEnabled::QueryAndPhysics;
    if(Mesh->GetCollisionEnabled()!=Collision)Mesh->SetCollisionEnabled(Collision);
    Mesh->SetCanEverAffectNavigation(!Environment.door);
   }else if(I==4){
    // The solid chest body remains in place.
   }else if(I==5){Actor->SetActorHiddenInGame(Environment.relic);}
   else if(I==6){
    Actor->SetActorLocation(Origin+(Environment.chest?FVector(560,562,-5):FVector(560,535,-30)));
    Actor->SetActorRotation(Environment.chest?FRotator(0,0,65):FRotator::ZeroRotator);
   }
   break;
  }
 }
}
int32 ACrossingOpeningGameMode::FindOpeningEnvironmentObject()const{
 using namespace CrossingOpeningEnvironment;
 if(!CanUseOpeningActivities()||Arena.active)return -1;
 const auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 if(!Pawn||!GetWorld())return -1;
 int32 Best=-1;double BestDistance=140.0*140.0;
 for(int32 I=0;I<6;++I){
  if(!Accessible(static_cast<Object>(I),static_cast<int>(Stage))||(I==5&&Environment.relic))continue;
  const FVector Position=Origin+EnvironmentPositions[I];
  const double D=FVector::DistSquared(Pawn->GetActorLocation(),Position);
  if(!Near(D)||D>BestDistance)continue;
  const AActor* Target=nullptr;for(const auto& Actor:Geometry)if(IsValid(Actor)&&Actor->ActorHasTag(EnvironmentTag(I))){Target=Actor.Get();break;}
  if(!Target)continue;
  FCollisionQueryParams Query(SCENE_QUERY_STAT(OpeningEnvironmentInteraction),false,Pawn);Query.AddIgnoredActor(Target);
  FCollisionObjectQueryParams Objects;Objects.AddObjectTypesToQuery(ECC_WorldStatic);Objects.AddObjectTypesToQuery(ECC_WorldDynamic);
  FHitResult Hit;
  if(GetWorld()->LineTraceSingleByObjectType(Hit,Pawn->GetActorLocation(),Position,Objects,Query))continue;
  Best=I;BestDistance=D;
 }
 return Best;
}
FString ACrossingOpeningGameMode::GetOpeningInteractionPrompt()const{
 const int32 Id=FindOpeningEnvironmentObject();
 return Id>=0?FString::Printf(TEXT("Interact [E/X]: %s"),EnvironmentNames[Id]):FString();
}
FString ACrossingOpeningGameMode::GetOpeningEnvironmentText()const{
 if(EnvironmentFeedbackRemaining>0.f)return EnvironmentFeedback;
 return FString::Printf(TEXT("Runes %u/3 | Supply keepsake: %s | Desert relic: %s"),Environment.progress,Environment.chest?TEXT("Owned"):TEXT("--"),Environment.relic?TEXT("Owned"):TEXT("--"));
}
bool ACrossingOpeningGameMode::InteractOpeningEnvironment(){
 using namespace CrossingOpeningEnvironment;
 const int32 Id=FindOpeningEnvironmentObject();if(Id<0)return false;
 const auto Before=Encode(Environment);
 const auto Result=Use(Environment,static_cast<Object>(Id),static_cast<int>(Stage));
 switch(Result){
 case CrossingOpeningEnvironment::Result::Reset:EnvironmentFeedback=TEXT("Rune sequence restarted");break;
 case CrossingOpeningEnvironment::Result::Progress:EnvironmentFeedback=TEXT("Rune accepted");break;
 case CrossingOpeningEnvironment::Result::Solved:EnvironmentFeedback=TEXT("Garden puzzle solved. Open the door.");break;
 case CrossingOpeningEnvironment::Result::Locked:EnvironmentFeedback=TEXT("Complete the rune puzzle and open the garden door");break;
 case CrossingOpeningEnvironment::Result::Opened:EnvironmentFeedback=TEXT("Garden door opened");break;
 case CrossingOpeningEnvironment::Result::Already:EnvironmentFeedback=TEXT("Already completed");break;
 case CrossingOpeningEnvironment::Result::Collected:
  if(Id==4){Needs.hunger=CrossingOpeningNeeds::Clamp(Needs.hunger-20);EnvironmentFeedback=TEXT("Supply keepsake collected; hunger reduced");}
  else{Energy=CrossingOpeningAbilities::Recover(Energy,15);EnvironmentFeedback=TEXT("Desert relic collected; energy restored");}
  break;
 default:return false;
 }
 EnvironmentFeedbackRemaining=3.f;
 if(Before!=Encode(Environment))SaveOpening();
 return true;
}
void ACrossingOpeningGameMode::UpdateOpeningExploration(){
 using namespace CrossingOpeningInventory;
 if(!CanUseOpeningActivities())return;
 const auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);if(!Pawn)return;
 const FVector P=Pawn->GetActorLocation()-Origin;
 const int S=static_cast<int>(Stage),L=Landmark(S);
 const FVector Target=L==0?FVector(1035,0,0):Objective();
 bool Changed=DiscoverNear(Inventory,S,FVector::Dist2D(P,Target));
 if((S==0||S==1)&&CrossingOpeningAction::SecretNear(FVector::Dist(P,FVector(-820,510,0))))Changed=DiscoverSecret(Inventory,S,5)||Changed;
 if(S==2&&CrossingOpeningAction::SecretNear(FVector::Dist(P,FVector(5520,-830,0))))Changed=DiscoverSecret(Inventory,S,6)||Changed;
 if((S==0||S==1)&&!Has(Inventory,ParkourBadge)&&ParkourProgress.next<3){
  if(const auto* Character=Cast<ACharacter>(Pawn)){
   const FVector Goal(200+ParkourProgress.next*200,-210,0);
   if(Land(ParkourProgress,Character->GetCharacterMovement()->IsFalling(),FVector::Dist2D(P,Goal),P.Z)&&ParkourProgress.next==3){Inventory.owned|=ParkourBadge;Changed=true;}
  }
 }
 if(Changed)SaveOpening();
}
void ACrossingOpeningGameMode::ToggleOpeningHistory(){
 if(IsOpeningHistoryOpen()){CloseOpeningMap();return;}
 if(!bOpeningMapOpen)ToggleOpeningMap();
 if(bOpeningMapOpen){bOpeningInventoryView=false;bTrainingBattle=false;bOpeningNeedsView=false;bOpeningHistoryView=true;HistorySelection=static_cast<int>(Stage);}
}
bool ACrossingOpeningGameMode::InspectOpeningHistory(int32 Node){
 if(!IsOpeningHistoryOpen()||!CrossingOpeningHistory::Visited(static_cast<int>(Stage),Node))return false;
 HistorySelection=Node;return true;
}
FString ACrossingOpeningGameMode::GetOpeningHistoryDetail()const{
 using namespace CrossingOpeningHistory;
 if(!Visited(static_cast<int>(Stage),HistorySelection))return FString();
 const auto& Node=Nodes[HistorySelection];
 if(Node.parent<0)return TEXT("Journey started at the farm.");
 const auto Choice=CrossingOpeningChoicePlan::At(Node.parent,Node.choice);
 return FString::Printf(TEXT("%s -> %s | %s"),UTF8_TO_TCHAR(Nodes[Node.parent].label),UTF8_TO_TCHAR(Node.label),UTF8_TO_TCHAR((bOpeningArabic?Choice.ar:Choice.en)));
}
FString ACrossingOpeningGameMode::GetOpeningHistoryEvidence()const{
 using namespace CrossingOpeningHistory;
 if(!Visited(static_cast<int>(Stage),HistorySelection))return FString();
 const unsigned M=DialogueAt(HistorySelection,DialogueMemory),T=TrialAt(HistorySelection,CompletedChallenges);
 FString Evidence;
 if(M&1u)Evidence+=TEXT("Asked traveller. ");
 if(M&4u)Evidence+=TEXT("Personal introduction. ");
 if(M&2u)Evidence+=TEXT("Asked Yamen. ");
 if(M&8u)Evidence+=TEXT("Promise to listen. ");
 if(T)Evidence+=TEXT("Trial completed. ");
 if(Needs.drinkStage&&HistorySelection==Needs.drinkStage-1)Evidence+=TEXT("Drank water. Deferred effect recorded. ");
 if(Evidence.IsEmpty())Evidence=TEXT("No recorded optional actions here.");
 return Evidence;
}
void ACrossingOpeningGameMode::ToggleOpeningMap(){
 if(bOpeningMapOpen){CloseOpeningMap();return;}
 if(!bBuilt||bOpeningMenu||IsOpeningCinematic()||bOpeningSettingsOpen)return;
 auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr;
 if(!PC||!PC->GetPawn())return;
 StopOpeningTraversal();bOpeningMapOpen=true;
 if(auto* Character=Cast<ACharacter>(PC->GetPawn())){
  Character->StopJumping();Character->GetCharacterMovement()->StopMovementImmediately();
 }
 PC->SetIgnoreMoveInput(true);PC->SetIgnoreLookInput(true);
}
void ACrossingOpeningGameMode::CloseOpeningMap(){
 if(!bOpeningMapOpen)return;
 bOpeningMapOpen=false;bOpeningHistoryView=false;bOpeningNeedsView=false;bOpeningInventoryView=false;bTrainingBattle=false;
 if(auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr){
  PC->SetIgnoreMoveInput(false);PC->SetIgnoreLookInput(false);
 }
}
bool ACrossingOpeningGameMode::PinOpeningRegion(int32 Region){
 if(!bOpeningMapOpen||bOpeningHistoryView||bOpeningNeedsView||bOpeningInventoryView||!CrossingOpeningMap::CanPin(static_cast<int>(Stage),Region))return false;
 PinnedRegion=PinnedRegion==Region?-1:Region;
 CloseOpeningMap();return true;
}
bool ACrossingOpeningGameMode::GetOpeningWaypoint(FVector& WorldPosition)const{
 if(!bBuilt||bOpeningMenu||!CrossingOpeningMap::CanPin(static_cast<int>(Stage),PinnedRegion))return false;
 const auto& Anchor=CrossingOpeningMap::Regions[PinnedRegion].anchor;
 WorldPosition=Origin+FVector(Anchor.x,Anchor.y,100.f);return true;
}
namespace {
 FString OpeningPreferencesPath(){return FPaths::Combine(OpeningSavedDirectory(),TEXT("CrossingOpeningPreferences.txt"));}
 constexpr bool OpeningMobile=PLATFORM_ANDROID!=0;
}
void ACrossingOpeningGameMode::LoadOpeningPreferences(){
 using namespace CrossingOpeningSettings;
 Preferences=Defaults(OpeningMobile);
 FString Data;
 if(FFileHelper::LoadFileToString(Data,*OpeningPreferencesPath())){
  FTCHARToUTF8 Bytes(*Data);
  PreferencesStatus=Decode(std::string_view(Bytes.Get(),Bytes.Length()),Preferences,OpeningMobile)?TEXT("Preferences loaded"):TEXT("Invalid preferences; defaults used");
 }else PreferencesStatus=TEXT("Default preferences");
 ApplyOpeningPreferences(true,true);
}
void ACrossingOpeningGameMode::SaveOpeningPreferences(){
 const auto Encoded=CrossingOpeningSettings::Encode(Preferences);
 const FString Path=OpeningPreferencesPath(),Temp=Path+TEXT(".tmp");
 IFileManager::Get().MakeDirectory(*FPaths::GetPath(Path),true);
 const bool bSaved=FFileHelper::SaveStringToFile(FString(UTF8_TO_TCHAR(Encoded.data())),*Temp,FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM)&&IFileManager::Get().Move(*Path,*Temp,true,true);
 PreferencesStatus=bSaved?TEXT("Preferences saved"):TEXT("Preferences write failed");
}
void ACrossingOpeningGameMode::ApplyOpeningPreferences(bool bGraphics,bool bTouch){
 using namespace CrossingOpeningSettings;
 const bool bNewAudio=Volume(Preferences)>0.f;
 const bool bNewArabic=Preferences.arabic!=0;
 if(bOpeningAudioEnabled!=bNewAudio||bOpeningArabic!=bNewArabic)ReplayOpeningVoice();
 bOpeningAudioEnabled=bNewAudio;bOpeningArabic=bNewArabic;bOpeningWeatherEffects=Preferences.rain!=0;
 for(auto& Audio:OpeningAudioCurrent)if(IsValid(Audio))Audio->SetVolumeMultiplier(Volume(Preferences));
 for(auto& Audio:OpeningAudioOutgoing)if(IsValid(Audio))Audio->SetVolumeMultiplier(Volume(Preferences));
 if(IsValid(OpeningVoice))OpeningVoice->SetVolumeMultiplier(.8f*Volume(Preferences));
 if(bBuilt)UpdateOpeningAudio();
 if(bGraphics&&!OpeningAutomationMode()&&GEngine)if(auto* Settings=GEngine->GetGameUserSettings()){
  Settings->SetOverallScalabilityLevel(Preferences.quality);
  Settings->SetFrameRateLimit(OpeningMobile?30.f:Preferences.quality==0?30.f:60.f);
  Settings->ApplyNonResolutionSettings();Settings->SaveSettings();
 }
 if(bTouch){
  auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr;
  if(PC&&PC->IsLocalController()){
   if(Preferences.touch&&!IsValid(OpeningTouchInterface))OpeningTouchInterface=LoadObject<UTouchInterface>(nullptr,TEXT("/Engine/MobileResources/HUD/DefaultVirtualJoysticks.DefaultVirtualJoysticks"));
   bTouchApplied=Preferences.touch&&IsValid(OpeningTouchInterface);
   PC->ActivateTouchInterface(bTouchApplied?OpeningTouchInterface.Get():nullptr);
   bTouchVisible=bTouchApplied&&!bOpeningMenu&&!bOpeningMapOpen&&!bOpeningSettingsOpen&&!IsOpeningCinematic();
   PC->SetVirtualJoystickVisibility(bTouchVisible);
   if(Preferences.touch&&!bTouchApplied)UE_LOG(LogTemp,Warning,TEXT("Opening touch interface unavailable"));
  }
 }
}
void ACrossingOpeningGameMode::UpdateOpeningTouchVisibility(){
 if(!bTouchApplied)return;
 const bool bWanted=!bOpeningMenu&&!bOpeningMapOpen&&!bOpeningSettingsOpen&&!IsOpeningCinematic();
 if(bWanted==bTouchVisible)return;
 if(auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr){PC->SetVirtualJoystickVisibility(bWanted);bTouchVisible=bWanted;}
}
void ACrossingOpeningGameMode::ChangeOpeningPreference(int32 Field,int32 Direction){
 if(Field<0||Field>=CrossingOpeningSettings::Count||!Direction)return;
 Preferences=CrossingOpeningSettings::Cycle(Preferences,Field,Direction,OpeningMobile);
 ApplyOpeningPreferences(Field==0,Field==3);SaveOpeningPreferences();
}
void ACrossingOpeningGameMode::ResetOpeningPreferences(){
 Preferences=CrossingOpeningSettings::Defaults(OpeningMobile);ApplyOpeningPreferences(true,true);SaveOpeningPreferences();
}
FString ACrossingOpeningGameMode::GetOpeningPreferenceText(int32 Field)const{
 const int Value=CrossingOpeningSettings::Value(Preferences,Field);
 if(bOpeningArabic)switch(Field){
 case 0:return FString::Printf(TEXT("%s: %s"),UTF8_TO_TCHAR("الرسومات"),UTF8_TO_TCHAR((Value==0?"منخفضة":Value==1?"متوسطة":"مرتفعة")));
 case 1:return FString::Printf(TEXT("%s: %d%%"),UTF8_TO_TCHAR("الصوت"),Value*25);
 case 2:return UTF8_TO_TCHAR("اللغة: العربية");
 case 3:return UTF8_TO_TCHAR((Value?"التحكم باللمس: تشغيل":"التحكم باللمس: إيقاف"));
 case 4:return FString::Printf(TEXT("%s: %s"),UTF8_TO_TCHAR("حساسية الكاميرا"),UTF8_TO_TCHAR((Value==0?"منخفضة":Value==1?"عادية":"مرتفعة")));
 case 5:return UTF8_TO_TCHAR((Value?"تفاصيل المطر: عادية":"تفاصيل المطر: مخفضة"));
 case 6:return UTF8_TO_TCHAR((Value?"كتم الصوت: تشغيل":"كتم الصوت: إيقاف"));
 default:break;
 }
 switch(Field){
 case 0:return FString::Printf(TEXT("Graphics: %s"),Value==0?TEXT("Low"):Value==1?TEXT("Medium"):TEXT("High"));
 case 1:return FString::Printf(TEXT("Volume: %d%%"),Value*25);
 case 2:return Value?TEXT("Language: Arabic"):TEXT("Language: English");
 case 3:return Value?TEXT("Touch controls: On"):TEXT("Touch controls: Off");
 case 4:return FString::Printf(TEXT("Look sensitivity: %s"),Value==0?TEXT("Low"):Value==1?TEXT("Normal"):TEXT("High"));
 case 5:return Value?TEXT("Rain detail: Standard"):TEXT("Rain detail: Reduced");
 case 6:return Value?TEXT("Mute: On"):TEXT("Mute: Off");
 default:return FString();
 }
}
void ACrossingOpeningGameMode::ToggleOpeningSettings(){
 if(bOpeningSettingsOpen){CloseOpeningSettings();return;}
 if(!bBuilt||bOpeningMapOpen||IsOpeningCinematic())return;
 auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr;
 if(!PC)return;
 StopOpeningTraversal();bOpeningSettingsOpen=true;SettingsSelection=0;
 if(!bOpeningMenu){
  if(auto* Character=Cast<ACharacter>(PC->GetPawn())){Character->StopJumping();Character->GetCharacterMovement()->StopMovementImmediately();}
  PC->SetIgnoreMoveInput(true);PC->SetIgnoreLookInput(true);
 }
 UpdateOpeningTouchVisibility();
}
void ACrossingOpeningGameMode::CloseOpeningSettings(){
 if(!bOpeningSettingsOpen)return;
 bOpeningSettingsOpen=false;
 if(!bOpeningMenu)if(auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr){PC->SetIgnoreMoveInput(false);PC->SetIgnoreLookInput(false);}
 UpdateOpeningTouchVisibility();
}
bool ACrossingOpeningGameMode::CanUseOpeningActivities()const{
 return bBuilt&&!bOpeningMenu&&!IsOpeningCinematic()&&!bOpeningMapOpen&&!bOpeningSettingsOpen&&!IsOpeningTraversing();
}
void ACrossingOpeningGameMode::ResetOpeningActivities(){
 AbilityRemaining=0.f;ChallengeRemaining=0.f;EnergyRegenElapsed=0.f;ChallengeStatus.Empty();
}
bool ACrossingOpeningGameMode::ActivateOpeningAbility(){
 namespace Power=CrossingOpeningAbilities;
 if(!CanUseOpeningActivities()||!Power::CanActivate(static_cast<int>(Stage),CompletedChallenges,Energy,IsOpeningAbilityActive()))return false;
 Energy-=Power::Cost(CompletedChallenges);AbilityRemaining=Power::Duration(CompletedChallenges);EnergyRegenElapsed=0.f;
 SaveOpening();return true;
}
bool ACrossingOpeningGameMode::StartOpeningChallenge(){
 namespace Power=CrossingOpeningAbilities;
 if(!CanUseOpeningActivities()||ChallengeRemaining>0.f)return false;
 if(!Power::CanStart(static_cast<int>(Stage),CompletedChallenges,GetObjectiveDistance())){
  ChallengeStatus=TEXT("Start between 2.6 and 14 m from an unfinished objective.");return false;
 }
 ChallengeRemaining=IsOpeningAbilityActive()?16.f:12.f;ChallengeStatus=TEXT("Reach the objective before time expires");return true;
}
void ACrossingOpeningGameMode::UpdateOpeningActivities(float DeltaSeconds){
 namespace Power=CrossingOpeningAbilities;
 if(!CanUseOpeningActivities())return;
 const float Step=FMath::IsFinite(DeltaSeconds)?FMath::Max(0.f,DeltaSeconds):0.f;
 const auto Clock=CrossingOpeningActivityClock::Advance(AbilityRemaining,Step);
 AbilityRemaining=Clock.remaining;
 if(Clock.expired)RefreshOpeningNPCs(Geometry,Origin,Stage,DialogueMemory,CompletedChallenges,false);
 if(Clock.recoverySeconds>0.f&&Power::Unlocked(static_cast<int>(Stage))&&Energy<100){
  EnergyRegenElapsed+=FMath::Min(Clock.recoverySeconds,100.f);
  const float Rate=static_cast<float>(CrossingOpeningNeeds::Regen(Needs));
  const int Points=FMath::FloorToInt(EnergyRegenElapsed*Rate);
  if(Points>0){Energy=Power::Recover(Energy,Points);EnergyRegenElapsed-=Points/Rate;}
 }
 if(ChallengeRemaining>0.f){
  ChallengeRemaining=FMath::Max(0.f,ChallengeRemaining-Step);
  switch(Power::Check(ChallengeRemaining,GetObjectiveDistance())){
  case Power::Result::Success:
   CompletedChallenges=static_cast<uint8>(Power::Complete(static_cast<int>(Stage),CompletedChallenges));
   ChallengeRemaining=0.f;Energy=Power::Recover(Energy,25);ChallengeStatus=TEXT("Challenge completed. Influence upgraded.");
   SaveOpening();break;
  case Power::Result::Failed:ChallengeStatus=TEXT("Time expired. Try again.");break;
  default:break;
  }
 }
}
FString ACrossingOpeningGameMode::GetOpeningAbilityText()const{
 namespace Power=CrossingOpeningAbilities;
 if(!Power::Unlocked(static_cast<int>(Stage)))return TEXT("CityInfluence: locked until crossing");
 if(IsOpeningAbilityActive())return FString::Printf(TEXT("Influence Lv%d | %.1fs | Energy %d/100"),Power::Rank(CompletedChallenges),AbilityRemaining,Energy);
 return FString::Printf(TEXT("Influence Lv%d | Cost %d | Energy %d/100"),Power::Rank(CompletedChallenges),Power::Cost(CompletedChallenges),Energy);
}
FString ACrossingOpeningGameMode::GetOpeningChallengeText()const{
 namespace Power=CrossingOpeningAbilities;
 if(ChallengeRemaining>0.f)return FString::Printf(TEXT("Reach objective: %.1fs | %.1fm"),ChallengeRemaining,GetObjectiveDistance()/100.f);
 if(Power::GuardRecognition(static_cast<int>(Stage),CompletedChallenges,IsOpeningAbilityActive()))return TEXT("Influence: guards recognise Khaled's preparation.");
 if(!ChallengeStatus.IsEmpty())return ChallengeStatus;
 const auto Bit=Power::ChallengeBit(static_cast<int>(Stage));
 return Bit&&(CompletedChallenges&Bit)?TEXT("Local challenge completed"):Bit?TEXT("Timed challenge available [T]"):TEXT("No local challenge");
}
void ACrossingOpeningGameMode::Tick(float DeltaSeconds){
 Super::Tick(DeltaSeconds);
 if(bBuilt){
  if(FrameSamples.Add(DeltaSeconds)){
   OpeningTickFPS=FrameSamples.FPS();
   OpeningWorstFrameMs=FrameSamples.WorstMs();
   OpeningSlowFramePercent=FrameSamples.SlowPercent();
   FrameSamples={};
   OpeningProcessRamMB=FPlatformMemory::GetStats().UsedPhysical/(1024ull*1024ull);
  }
 }
 if(bBuilt&&!bOpeningMenu){
  if(!IsOpeningCinematic()&&!bOpeningMapOpen&&!bOpeningSettingsOpen){
   const int Before=GetOpeningMinute();WorldMinute=CrossingOpeningClock::Advance(WorldMinute,DeltaSeconds);
   CrossingOpeningNeeds::Elapse(Needs,Before,GetOpeningMinute());
  }
  UpdateOpeningLighting();
  UpdateOpeningAudio();
  UpdateOpeningVoice(DeltaSeconds);
  UpdateOpeningCinematic(DeltaSeconds);
  UpdateOpeningAction(DeltaSeconds);
  UpdateOpeningActivities(DeltaSeconds);
  UpdateOpeningExploration();
  EnvironmentFeedbackRemaining=FMath::Max(0.f,EnvironmentFeedbackRemaining-FMath::Max(0.f,DeltaSeconds));
 }
 if(auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr){
  if(APawn* Pawn=PC->GetPawn())if(bBuilt&&Pawn->GetActorLocation().Z<Origin.Z-280.f){
   // Recover at scene entrances, not at occupied NPC objectives.
   FVector Safe=FVector::ZeroVector;
   switch(Stage){
   case ECrossingOpeningStage::Canal:Safe=FVector(760,0,0);break;
   case ECrossingOpeningStage::Desert:Safe=FVector(3900,0,0);break;
   case ECrossingOpeningStage::CityEntry:case ECrossingOpeningStage::Arrest:Safe=FVector(5900,0,0);break;
   case ECrossingOpeningStage::King:case ECrossingOpeningStage::RoyalStatus:case ECrossingOpeningStage::Coronation:Safe=FVector(7920,0,0);break;
   case ECrossingOpeningStage::Prison:case ECrossingOpeningStage::EscapePending:case ECrossingOpeningStage::StayPending:Safe=FVector(10200,0,0);break;
   default:break;
   }
   CloseOpeningSettings();CloseOpeningMap();FinishOpeningCinematic(false);ResetOpeningActivities();ResetOpeningExplorationSession();MoveTo(Safe,Stage);
   RefreshOpeningNPCs(Geometry,Origin,Stage,DialogueMemory,CompletedChallenges,false);
  }
  UpdateOpeningTouchVisibility();
  if(bBuilt&&PC->WasInputKeyJustPressed(EKeys::F9)){ContinueOpening();return;}
  if(PC->WasInputKeyJustPressed(EKeys::F4)||PC->WasInputKeyJustPressed(EKeys::Gamepad_Special_Right)){ToggleOpeningSettings();return;}
  if(bOpeningSettingsOpen){
   if(PC->WasInputKeyJustPressed(EKeys::Escape)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Right))CloseOpeningSettings();
   else if(PC->WasInputKeyJustPressed(EKeys::Up)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Up))SettingsSelection=(SettingsSelection+6)%7;
   else if(PC->WasInputKeyJustPressed(EKeys::Down)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Down))SettingsSelection=(SettingsSelection+1)%7;
   else if(PC->WasInputKeyJustPressed(EKeys::Left)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Left))ChangeOpeningPreference(SettingsSelection,-1);
   else if(PC->WasInputKeyJustPressed(EKeys::Right)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Right)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Bottom))ChangeOpeningPreference(SettingsSelection,1);
   else if(PC->WasInputKeyJustPressed(EKeys::R)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Top))ResetOpeningPreferences();
   return;
  }
  if(PC->WasInputKeyJustPressed(EKeys::I)||(IsOpeningNeedsOpen()&&PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Left))){ToggleOpeningInventory();return;}
  if(IsOpeningInventoryOpen()){
   if(PC->WasInputKeyJustPressed(EKeys::Escape)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Right))CloseOpeningMap();
   else if(PC->WasInputKeyJustPressed(EKeys::One)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Up))UseOpeningItem(0);
   else if(PC->WasInputKeyJustPressed(EKeys::Two)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Left))UseOpeningItem(1);
   else if(PC->WasInputKeyJustPressed(EKeys::Three)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Right))UseOpeningItem(3);
   else if(PC->WasInputKeyJustPressed(EKeys::A)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Bottom))OpeningBattleAction(false);
   else if(PC->WasInputKeyJustPressed(EKeys::G)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Top))OpeningBattleAction(true);
   return;
  }
  if(PC->WasInputKeyJustPressed(EKeys::N)||((!bOpeningMapOpen||IsOpeningNeedsOpen())&&PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Down))){ToggleOpeningNeeds();return;}
  if(PC->WasInputKeyJustPressed(EKeys::J)||PC->WasInputKeyJustPressed(EKeys::Gamepad_Special_Left)){ToggleOpeningHistory();return;}
  if(IsOpeningNeedsOpen()){
   if(PC->WasInputKeyJustPressed(EKeys::Escape)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Right)||PC->WasInputKeyJustPressed(EKeys::M))CloseOpeningMap();
   else if(PC->WasInputKeyJustPressed(EKeys::D)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Bottom))DrinkOpeningWater();
   else if(PC->WasInputKeyJustPressed(EKeys::R)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Top))RestOpening();
   return;
  }
  if(IsOpeningHistoryOpen()){
   if(PC->WasInputKeyJustPressed(EKeys::Escape)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Right)||PC->WasInputKeyJustPressed(EKeys::M))CloseOpeningMap();
   else if(PC->WasInputKeyJustPressed(EKeys::Left)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Left)){const int P=CrossingOpeningHistory::Nodes[HistorySelection].parent;if(P>=0)InspectOpeningHistory(P);}
   else if(PC->WasInputKeyJustPressed(EKeys::Right)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Right)){for(int N=1;N<CrossingOpeningHistory::Count;++N)if(CrossingOpeningHistory::Nodes[N].parent==HistorySelection&&InspectOpeningHistory(N))break;}
   return;
  }
  if(bOpeningMapOpen){
   if(PC->WasInputKeyJustPressed(EKeys::M)||PC->WasInputKeyJustPressed(EKeys::Escape)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Right))CloseOpeningMap();
   return;
  }
  if(PC->WasInputKeyJustPressed(EKeys::M))ToggleOpeningMap();
  else if(IsOpeningCinematic()&&PC->WasInputKeyJustPressed(EKeys::F11))SkipOpeningCinematic();
  else if(bBuilt&&!bOpeningMenu&&PC->WasInputKeyJustPressed(EKeys::F5))SaveOpening();
  else if(bBuilt&&!bOpeningMenu&&PC->WasInputKeyJustPressed(EKeys::F6))ToggleOpeningWeatherEffects();
  else if(bBuilt&&!bOpeningMenu&&PC->WasInputKeyJustPressed(EKeys::F7))ToggleOpeningAudio();
  else if(bBuilt&&PC->WasInputKeyJustPressed(EKeys::F8))ToggleOpeningLanguage();
  else if(bBuilt&&!bOpeningMenu&&PC->WasInputKeyJustPressed(EKeys::F10))ReplayOpeningVoice();
  else if(PC->WasInputKeyJustPressed(EKeys::B))StartOpeningArena();
  else if(PC->WasInputKeyJustPressed(EKeys::H))StartOpeningTraversal();
  else if(PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Top)){if(Stage==ECrossingOpeningStage::Desert)StartOpeningArena();else StartOpeningTraversal();}
  else if(PC->WasInputKeyJustPressed(EKeys::E))InteractOpeningEnvironment();
  else if(PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Left)){if(Arena.active)OpeningArenaAttack();else InteractOpeningEnvironment();}
  else if(PC->WasInputKeyJustPressed(EKeys::V))OpeningArenaAttack();
  else if(PC->WasInputKeyJustPressed(EKeys::G)||PC->WasInputKeyJustPressed(EKeys::Gamepad_RightTrigger))OpeningArenaGuard();
  else if(PC->WasInputKeyJustPressed(EKeys::X)||PC->WasInputKeyJustPressed(EKeys::Gamepad_FaceButton_Right))OpeningArenaDodge();
  else if(PC->WasInputKeyJustPressed(EKeys::Q)||PC->WasInputKeyJustPressed(EKeys::Gamepad_RightShoulder))ActivateOpeningAbility();
  else if(PC->WasInputKeyJustPressed(EKeys::T)||PC->WasInputKeyJustPressed(EKeys::Gamepad_LeftShoulder))StartOpeningChallenge();
  else if(PC->WasInputKeyJustPressed(EKeys::Three)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Up))ChooseOptionalDialogue();
  else if(PC->WasInputKeyJustPressed(EKeys::One)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Left))ChooseOpening(0);
  else if(PC->WasInputKeyJustPressed(EKeys::Two)||PC->WasInputKeyJustPressed(EKeys::Gamepad_DPad_Right))ChooseOpening(1);
 }
}

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FCrossingOpeningCheckpointIO,"Crossing.Opening.CheckpointIO",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FCrossingOpeningCheckpointIO::RunTest(const FString& Parameters){
 (void)Parameters;
 const FString Directory=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation"),TEXT("CheckpointIO-")+FGuid::NewGuid().ToString());
 const FString Path=FPaths::Combine(Directory,TEXT("fixture.txt"));
 if(!TestTrue(TEXT("Create isolated fixture directory"),IFileManager::Get().MakeDirectory(*Directory,true)))return false;
 ECrossingOpeningStage Stage=ECrossingOpeningStage::Farm;
 uint8 Memory=0,Completed=0;int32 Minute=0,Energy=0;
 CrossingOpeningNeeds::State Needs;CrossingOpeningInventory::State Inventory;CrossingOpeningEnvironment::State Environment;
 const auto Read=[&](){return ReadOpeningCheckpoint(Stage,Memory,Minute,Completed,Energy,Needs,Inventory,Environment,Path);};
 const TCHAR* Fixtures[]={TEXT("1:2"),TEXT("2:2:0,1,2"),TEXT("3:2:0,1,2:1"),TEXT("4:2:0,1,2:1"),TEXT("5:2:0,1,2:1:600"),TEXT("6:2:0,1,2:1:600:1:75"),TEXT("7:2:0,1,2:1:600:1:75:10,10,17,0,1,1,2"),TEXT("8:2:0,1,2:1:600:1:75:10,10,17,0,1,1,2:7,1,0"),TEXT("9:2:0,1,2:1:600:1:75:10,10,17,0,1,1,2:7,1,0:3111")};
 for(int32 I=0;I<UE_ARRAY_COUNT(Fixtures);++I){
  if(!TestTrue(TEXT("Write legacy fixture"),FFileHelper::SaveStringToFile(Fixtures[I],*Path)))continue;
  if(!TestTrue(FString::Printf(TEXT("Read V%d"),I+1),Read()))continue;
  TestEqual(TEXT("Stage"),static_cast<int32>(Stage),2);
  TestEqual(TEXT("Dialogue"),static_cast<int32>(Memory),I>=2?1:0);
  TestEqual(TEXT("Minute"),Minute,I>=4?600:480);
  TestEqual(TEXT("Completed"),static_cast<int32>(Completed),I>=5?1:0);
  TestEqual(TEXT("Energy"),Energy,I>=5?75:100);
  TestEqual(TEXT("Crossing count"),Needs.crossings,1);
  TestEqual(TEXT("Water decision"),Needs.drinkStage,I>=6?1:0);
  TestEqual(TEXT("Water consumed"),bool(Inventory.spent&CrossingOpeningInventory::Water),I>=6);
  TestEqual(TEXT("Chest collected"),Environment.chest,I>=8);
  TestEqual(TEXT("Relic collected"),Environment.relic,I>=8);
 }
 if(TestTrue(TEXT("Write latest through production writer"),WriteOpeningCheckpoint(ECrossingOpeningStage::Desert,1,600,1,75,Needs,Inventory,Environment,Path))){
  TestFalse(TEXT("Temporary file removed by successful move"),IFileManager::Get().FileExists(*(Path+TEXT(".tmp"))));
  TestTrue(TEXT("Read production V9"),Read());
  FString Data;TestTrue(TEXT("Read raw persisted text"),FFileHelper::LoadFileToString(Data,*Path));
  TestEqual(TEXT("Canonical V9 bytes as text"),Data,FString(Fixtures[8]));
 }
 const TCHAR* Invalid[]={TEXT("0:2"),TEXT("9:2:0,1,5:1:600:1:75:10,10,17,0,1,1,2:7,1,0:3111"),TEXT("9:2:0,1,2:4:600:1:75:10,10,17,0,1,1,2:7,1,0:3111"),TEXT("9:2:0,1,2:1:600:1:75:10,10,17,0,1,1,2:7,0,0:3111"),TEXT("9:2:0,1,2:1:600:1:75:10,10,17,0,1,1,2:7,1,0:0010"),TEXT("9:2:0,1,2:1:600:1:75:10,10,17,0,1,1,2:7,1,0:3111:extra")};
 for(const TCHAR* Fixture:Invalid){
  if(TestTrue(TEXT("Write corrupt fixture"),FFileHelper::SaveStringToFile(Fixture,*Path))){
   TestFalse(TEXT("Reject corrupt checkpoint"),Read());
   TestEqual(TEXT("Reject without mutating stage"),static_cast<int32>(Stage),2);
   TestEqual(TEXT("Reject without mutating energy"),Energy,75);
  }
 }
 TestFalse(TEXT("Reject invalid writer energy"),WriteOpeningCheckpoint(ECrossingOpeningStage::Desert,1,600,1,101,Needs,Inventory,Environment,Path));
 IFileManager::Get().DeleteDirectory(*Directory,false,true);
 return !HasAnyErrors();
}
#endif
