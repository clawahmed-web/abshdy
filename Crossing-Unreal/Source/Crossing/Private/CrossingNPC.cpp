#include "CrossingNPC.h"
#include "CrossingOpeningReactions.h"
#include "CrossingOpeningSchedule.h"
#include "CrossingOpeningGameMode.h"
#include "Engine/World.h"
#include "CollisionQueryParams.h"
#include "CollisionShape.h"
#include "CrossingAppearanceProfile.h"
#include "Animation/AnimBlueprintGeneratedClass.h"
#include "Animation/AnimInstance.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Components/TextRenderComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Pawn.h"
#include "Kismet/GameplayStatics.h"
#include "UObject/ConstructorHelpers.h"
ACrossingNPC::ACrossingNPC(){
 PrimaryActorTick.bCanEverTick=true;
 PrimaryActorTick.bStartWithTickEnabled=false;
 RootComponent=CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
 Body=CreateDefaultSubobject<USkeletalMeshComponent>(TEXT("Body"));
 Body->SetupAttachment(RootComponent);Body->SetCollisionEnabled(ECollisionEnabled::NoCollision);
 Nameplate=CreateDefaultSubobject<UTextRenderComponent>(TEXT("Name"));
 Nameplate->SetupAttachment(RootComponent);Nameplate->SetRelativeLocation(FVector(0,0,195));
 Nameplate->SetHorizontalAlignment(EHTA_Center);Nameplate->SetWorldSize(24.f);
 Nameplate->SetTextRenderColor(FColor(255,220,90));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 const FVector Positions[]={FVector(0,0,155),FVector(0,0,110),FVector(0,-25,105),FVector(0,25,105),FVector(0,-11,40),FVector(0,11,40)};
 const FVector Scales[]={FVector(.30,.27,.30),FVector(.25,.40,.55),FVector(.15,.15,.58),FVector(.15,.15,.58),FVector(.18,.18,.76),FVector(.18,.18,.76)};
 for(int32 I=0;I<6;++I){
  auto* Part=CreateDefaultSubobject<UStaticMeshComponent>(FName(*FString::Printf(TEXT("Proxy%d"),I)));
  Part->SetupAttachment(RootComponent);Part->SetStaticMesh(I==0?Sphere.Object:Cube.Object);
  Part->SetRelativeLocation(Positions[I]);Part->SetRelativeScale3D(Scales[I]);
  Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);ProxyParts.Add(Part);
 }
}
void ACrossingNPC::BeginPlay(){
 Super::BeginPlay();
 Home=GetActorLocation();
 SetActorTickEnabled(bEnablePatrol&&PatrolOffsets.Num()>0);
 Nameplate->SetText(FText::FromName(CharacterId));
 if(Profile)ApplyProfile(Profile);
 else if(Body->GetSkeletalMeshAsset())for(const auto& Part:ProxyParts)Part->SetVisibility(false);
}
bool ACrossingNPC::ApplyProfile(UCrossingAppearanceProfile* NewProfile){
 if(!NewProfile)return false;
 if(!NewProfile->CharacterId.IsNone()&&NewProfile->CharacterId!=CharacterId)return false;
 auto* Mesh=NewProfile->Body.LoadSynchronous();
 if(!Mesh||!Mesh->GetSkeleton())return false;
 auto* Animation=NewProfile->Animation.LoadSynchronous();
 if(!NewProfile->Animation.IsNull()&&!Animation)return false;
 if(const auto* BP=Cast<UAnimBlueprintGeneratedClass>(Animation))if(BP->GetTargetSkeleton()!=Mesh->GetSkeleton())return false;
 Body->SetSkeletalMesh(Mesh);Body->SetAnimInstanceClass(Animation);
 Body->SetRelativeTransform(NewProfile->MeshTransform);Body->SetForcedLOD(NewProfile->ForcedLOD);
 for(const auto& Part:ProxyParts)Part->SetVisibility(false);
 Profile=NewProfile;return true;
}
void ACrossingNPC::ReactToMarket(EMarketStage Stage){
 MarketStage=Stage;GestureTime=0.f;
 const bool bSelected=(Stage==EMarketStage::MeetYemen&&CharacterId==TEXT("Yemen"))||(Stage==EMarketStage::MeetAseel&&CharacterId==TEXT("Aseel"));
 Nameplate->SetTextRenderColor(bSelected?FColor::Green:FColor(255,220,90));
 for(const auto& Part:ProxyParts)Part->SetRelativeRotation(FRotator::ZeroRotator);
 SetActorTickEnabled(Stage==EMarketStage::Decision||bSelected||(Stage==EMarketStage::Arrival&&bEnablePatrol&&PatrolOffsets.Num()>0));
 OnMarketReaction(Stage);
}
void ACrossingNPC::SetOpeningReaction(uint8 Mood,float LateralOffset){
 if(bOpeningReaction&&OpeningMood==Mood&&FMath::IsNearlyEqual(OpeningOffset,LateralOffset))return;
 bOpeningReaction=true;OpeningMood=Mood;OpeningOffset=FMath::Clamp(LateralOffset,-35.f,35.f);
 GestureTime=0.f;
 const auto Reaction=static_cast<CrossingOpeningReactions::Mood>(OpeningMood);
 const bool bDormant=Reaction==CrossingOpeningReactions::Mood::Dormant;
 Nameplate->SetTextRenderColor(Reaction==CrossingOpeningReactions::Mood::Wary?FColor(255,140,90):Reaction==CrossingOpeningReactions::Mood::Trusted?FColor::Green:Reaction==CrossingOpeningReactions::Mood::Welcoming?FColor(100,210,255):FColor(255,220,90));
 for(const auto& Part:ProxyParts)Part->SetRelativeRotation(FRotator::ZeroRotator);
 if(bDormant){SetActorLocation(Home);SetActorRotation(FRotator(0,180,0));ActualSpeed=0.f;}
 SetActorTickEnabled(!bDormant);
}
void ACrossingNPC::UpdateOpeningReaction(float DeltaSeconds){
 using CrossingOpeningReactions::Mood;
 const auto Reaction=static_cast<Mood>(OpeningMood);
 const auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 const bool bNear=Pawn&&FVector::DistSquared2D(Pawn->GetActorLocation(),Home)<FMath::Square(800.f);
 const FVector Before=GetActorLocation();
 // A demo day lasts 120 real seconds. Player proximity takes priority over the routine.
 namespace Schedule=CrossingOpeningSchedule;
 const auto Role=CharacterId==TEXT("Traveller")?Schedule::Role::Traveller:CharacterId==TEXT("GuardWest")||CharacterId==TEXT("GuardEast")?Schedule::Role::Guard:CharacterId==TEXT("Yamen")?Schedule::Role::Yamen:CharacterId==TEXT("King")?Schedule::Role::King:Schedule::Role::Other;
 const auto* OpeningGM=GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>();
 const int Minute=OpeningGM?OpeningGM->GetOpeningMinute():480;
 const float Offset=static_cast<float>(Schedule::Target(Role,Minute,bNear,FMath::RoundToInt(OpeningOffset),CharacterId==TEXT("GuardWest")));
 const FVector Target=Home+FVector(0,Offset,0);
 const FVector Next=FMath::VInterpConstantTo(Before,Target,FMath::Clamp(DeltaSeconds,0.f,.1f),40.f);
 if(!Before.Equals(Next,.1f)){
  const bool bPlayerBlocks=Pawn&&Schedule::AvoidPlayer(FVector::DistSquared2D(Pawn->GetActorLocation(),Before),FVector::DistSquared2D(Pawn->GetActorLocation(),Next));
  FCollisionQueryParams Query(SCENE_QUERY_STAT(OpeningNPCMovement),false,this);
  if(Pawn)Query.AddIgnoredActor(Pawn);
  FCollisionObjectQueryParams Objects;Objects.AddObjectTypesToQuery(ECC_WorldStatic);Objects.AddObjectTypesToQuery(ECC_WorldDynamic);
  FHitResult Hit;
  const FVector Lift(0,0,75);
  const bool bObstacle=GetWorld()->SweepSingleByObjectType(Hit,Before+Lift,Next+Lift,FQuat::Identity,Objects,FCollisionShape::MakeSphere(22.f),Query);
  if(!bPlayerBlocks&&!bObstacle)SetActorLocation(Next);
 }
 ActualSpeed=DeltaSeconds>0.f?FVector::Dist2D(Before,GetActorLocation())/DeltaSeconds:0.f;
 if(ActualSpeed>1.f&&!bNear){
  const FVector Delta=GetActorLocation()-Before;
  SetActorRotation(FMath::RInterpTo(GetActorRotation(),FRotator(0,Delta.Rotation().Yaw,0),DeltaSeconds,4.f));
 }else if(bNear){
  const FVector Delta=Pawn->GetActorLocation()-GetActorLocation();
  if(Delta.SizeSquared2D()>1.f)SetActorRotation(FMath::RInterpTo(GetActorRotation(),FRotator(0,Delta.Rotation().Yaw,0),DeltaSeconds,4.f));
 }
 if(!Body->GetSkeletalMeshAsset()&&ProxyParts.Num()==6){
  GestureTime+=DeltaSeconds;
  WalkPhase+=DeltaSeconds*6.f;
  const float Swing=FMath::Sin(WalkPhase)*22.f*FMath::Clamp(ActualSpeed/40.f,0.f,1.f);
  const float Gesture=bNear&&Reaction!=Mood::Neutral?FMath::Sin(GestureTime*3.f)*(Reaction==Mood::Trusted?15.f:8.f):0.f;
  const float Arm=ActualSpeed>1.f?Swing:Gesture;
  ProxyParts[2]->SetRelativeRotation(FRotator(Arm,0,0));
  ProxyParts[3]->SetRelativeRotation(FRotator(-Arm,0,0));
  ProxyParts[4]->SetRelativeRotation(FRotator(-Swing,0,0));
  ProxyParts[5]->SetRelativeRotation(FRotator(Swing,0,0));
 }
}
void ACrossingNPC::Tick(float DeltaSeconds){
 Super::Tick(DeltaSeconds);
 if(bOpeningReaction){UpdateOpeningReaction(DeltaSeconds);return;}
 if(MarketStage==EMarketStage::Arrival&&bEnablePatrol&&PatrolOffsets.Num()>0){UpdatePatrol(DeltaSeconds);return;}
 ActualSpeed=0.f;
 if(auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0)){
  const FVector Delta=Pawn->GetActorLocation()-GetActorLocation();
  if(Delta.SizeSquared2D()<FMath::Square(1000.f)&&Delta.SizeSquared2D()>1.f){
   SetActorRotation(FMath::RInterpTo(GetActorRotation(),FRotator(0,Delta.Rotation().Yaw,0),DeltaSeconds,5.f));
  }
 }
 GestureTime+=DeltaSeconds;
 if(!Body->GetSkeletalMeshAsset()&&ProxyParts.Num()==6){
  const float Angle=FMath::Sin(GestureTime*4.f)*18.f;
  ProxyParts[2]->SetRelativeRotation(FRotator(Angle,0,0));
  ProxyParts[3]->SetRelativeRotation(FRotator(-Angle,0,0));
 }
 if(MarketStage!=EMarketStage::Decision&&GestureTime>2.f){
  for(const auto& Part:ProxyParts)Part->SetRelativeRotation(FRotator::ZeroRotator);
  SetActorTickEnabled(false);
 }
}

void ACrossingNPC::ConfigurePatrol(const TArray<FVector>& Offsets){
 PatrolOffsets=Offsets;PatrolIndex=0;WaitRemaining=0.f;
 Home=GetActorLocation();bEnablePatrol=Offsets.Num()>0;
 SetActorTickEnabled(bEnablePatrol&&MarketStage==EMarketStage::Arrival);
}
void ACrossingNPC::UpdatePatrol(float DeltaSeconds){
 ActualSpeed=0.f;
 if(WaitRemaining>0.f){WaitRemaining=FMath::Max(0.f,WaitRemaining-DeltaSeconds);}
 else{
  const FVector Offset=PatrolOffsets[PatrolIndex];
  const FVector Target=Home+FVector(Offset.X,Offset.Y,0.f);
  const FVector Delta=Target-GetActorLocation();
  if(Delta.SizeSquared2D()<FMath::Square(8.f)){PatrolIndex=(PatrolIndex+1)%PatrolOffsets.Num();WaitRemaining=DwellSeconds;}
  else{
   const FVector Direction=Delta.GetSafeNormal2D();
   const float Step=FMath::Min(static_cast<float>(Delta.Size2D()),PatrolSpeed*DeltaSeconds);
   // Only for authored clear, flat prototype waypoints. Not a navigation mesh.
   FHitResult Hit;
   const FVector Before=GetActorLocation();
   SetActorLocation(Before+Direction*Step,true,&Hit);
   ActualSpeed=DeltaSeconds>0.f?FVector::Dist2D(Before,GetActorLocation())/DeltaSeconds:0.f;
   SetActorRotation(FMath::RInterpTo(GetActorRotation(),Direction.Rotation(),DeltaSeconds,5.f));
   if(Hit.bBlockingHit){PatrolIndex=(PatrolIndex+1)%PatrolOffsets.Num();WaitRemaining=DwellSeconds;}
  }
 }
 if(!Body->GetSkeletalMeshAsset()&&ProxyParts.Num()==6){
  WalkPhase+=DeltaSeconds*6.f;
  const float Swing=FMath::Sin(WalkPhase)*22.f*FMath::Clamp(ActualSpeed/FMath::Max(PatrolSpeed,1.f),0.f,1.f);
  ProxyParts[2]->SetRelativeRotation(FRotator(Swing,0,0));ProxyParts[3]->SetRelativeRotation(FRotator(-Swing,0,0));
  ProxyParts[4]->SetRelativeRotation(FRotator(-Swing,0,0));ProxyParts[5]->SetRelativeRotation(FRotator(Swing,0,0));
 }
}
