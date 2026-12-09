import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography } from '../../core/theme';
import { useLanguage } from '../../hooks/useLanguage';
import { TodayScreen } from '../screens/TodayScreen';
import { PantryScreen } from '../screens/PantryScreen';

const Tab = createBottomTabNavigator();

function TabBarIcon({ route, focused }) {
  let iconName;
  if (route.name === 'Today') {
    iconName = focused ? 'sunny' : 'sunny-outline';
  } else if (route.name === 'Pantry') {
    iconName = focused ? 'basket' : 'basket-outline';
  }
  return <Ionicons name={iconName} size={18} color={focused ? colors.sage : colors.textTertiary} />;
}

export function AppNavigator({
  pantryItems,
  pantryActions,
  nutritionState,
  onLogMeal,
  premium,
  onSubscribe,
  onUndoPantry,
  onDeleteEntry,
  onRecordIntake,
}) {
  const { t } = useLanguage();

  return (
    <NavigationContainer documentTitle={{ formatter: () => 'Foodmate' }}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarIcon: (props) => <TabBarIcon route={route} {...props} />,
          tabBarActiveTintColor: colors.sage,
          tabBarInactiveTintColor: colors.textTertiary,
          safeAreaInsets: { top: 0, right: 0, bottom: 0, left: 0 },
          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingBottom: 8,
            paddingTop: 4,
            height: 58,
            elevation: 0,
            shadowOpacity: 0,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            lineHeight: 16,
            marginTop: 0,
            flexShrink: 0,
          },
        })}
      >
        <Tab.Screen name="Today" options={{ tabBarLabel: t('today') }}>
          {() => (
            <TodayScreen
              pantryItems={pantryItems}
              nutritionState={nutritionState}
              onLogMeal={onLogMeal}
              premium={premium}
              onSubscribe={onSubscribe}
              canUndo={pantryActions.canUndo}
              onUndo={() => onUndoPantry()}
              onDeleteEntry={onDeleteEntry}
            />
          )}
        </Tab.Screen>
        <Tab.Screen name="Pantry" options={{ tabBarLabel: t('pantry') }}>
          {() => (
            <PantryScreen
              items={pantryActions.items}
              loading={pantryActions.loading}
              onAdd={pantryActions.addItem}
              onUpdate={pantryActions.updateItem}
              onDelete={pantryActions.deleteItem}
              onConsume={pantryActions.applyUsage}
              canUndo={pantryActions.canUndo}
              onUndo={onUndoPantry}
              onRecordIntake={onRecordIntake}
              onPublishUndo={pantryActions.publishUndo}
              onDeleteEntry={onDeleteEntry}
              canScan={pantryActions.canScan}
              useScan={pantryActions.useScan}
              refresh={pantryActions.refresh}
            />
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}
