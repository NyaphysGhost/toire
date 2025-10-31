// アプリケーションの状態管理
const app = {
    map: null,
    userLocation: null,
    markers: [],
    infoWindow: null,
    directionsService: null,
    directionsRenderer: null,
    toilets: []
};

// ページ読み込み時の初期化
document.addEventListener('DOMContentLoaded', () => {
    // Google Maps APIを動的に読み込む
    loadGoogleMapsAPI();

    // ボタンイベントの設定
    document.getElementById('findToilets').addEventListener('click', findNearbyToilets);
});

// Google Maps APIの読み込み
function loadGoogleMapsAPI() {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&libraries=places&language=ja`;
    script.async = true;
    script.defer = true;
    script.onload = initMap;
    script.onerror = () => {
        showStatus('Google Maps APIの読み込みに失敗しました。APIキーを確認してください。', 'error');
    };
    document.head.appendChild(script);
}

// マップの初期化
function initMap() {
    // デフォルト位置（東京駅）
    const defaultLocation = { lat: 35.6812, lng: 139.7671 };

    app.map = new google.maps.Map(document.getElementById('map'), {
        center: defaultLocation,
        zoom: 15,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        styles: [
            {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ]
    });

    app.infoWindow = new google.maps.InfoWindow();
    app.directionsService = new google.maps.DirectionsService();
    app.directionsRenderer = new google.maps.DirectionsRenderer({
        map: app.map,
        suppressMarkers: false
    });

    showStatus('マップが読み込まれました。ボタンをクリックして近くのトイレを検索してください。', 'info');
}

// 近くのトイレを検索
async function findNearbyToilets() {
    const button = document.getElementById('findToilets');
    button.disabled = true;
    showStatus('現在地を取得中...', 'info');

    try {
        // 現在地を取得
        const position = await getCurrentPosition();
        app.userLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
        };

        // マップを現在地に移動
        app.map.setCenter(app.userLocation);
        app.map.setZoom(15);

        // 現在地にマーカーを追加
        clearMarkers();
        new google.maps.Marker({
            position: app.userLocation,
            map: app.map,
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 10,
                fillColor: '#4285F4',
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2
            },
            title: '現在地'
        });

        showStatus('近くの公衆トイレを検索中...', 'info');

        // Places APIで近くのトイレを検索
        await searchNearbyToilets();

    } catch (error) {
        showStatus(`エラー: ${error.message}`, 'error');
        console.error('Error:', error);
    } finally {
        button.disabled = false;
    }
}

// Geolocation APIで現在地を取得
function getCurrentPosition() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('お使いのブラウザは位置情報に対応していません。'));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            resolve,
            (error) => {
                let message = '位置情報の取得に失敗しました。';
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        message = '位置情報の使用が拒否されました。ブラウザの設定を確認してください。';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message = '位置情報が利用できません。';
                        break;
                    case error.TIMEOUT:
                        message = '位置情報の取得がタイムアウトしました。';
                        break;
                }
                reject(new Error(message));
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    });
}

// Places APIで近くのトイレを検索
function searchNearbyToilets() {
    return new Promise((resolve, reject) => {
        const service = new google.maps.places.PlacesService(app.map);

        // 複数のキーワードで検索
        const keywords = ['トイレ', '公衆トイレ', 'toilet', 'restroom', '公園', 'park'];
        const searchPromises = [];

        keywords.forEach(keyword => {
            const request = {
                location: app.userLocation,
                radius: 1000, // 1km以内
                keyword: keyword,
                language: 'ja'
            };

            searchPromises.push(
                new Promise((res) => {
                    service.nearbySearch(request, (results, status) => {
                        if (status === google.maps.places.PlacesServiceStatus.OK) {
                            res(results);
                        } else {
                            res([]);
                        }
                    });
                })
            );
        });

        Promise.all(searchPromises).then(resultsArray => {
            // 全ての検索結果を結合
            let allResults = [];
            resultsArray.forEach(results => {
                allResults = allResults.concat(results);
            });

            // 重複を削除（place_idで判定）
            const uniqueResults = [];
            const seenIds = new Set();

            allResults.forEach(place => {
                if (!seenIds.has(place.place_id)) {
                    seenIds.add(place.place_id);
                    uniqueResults.push(place);
                }
            });

            // トイレに関連する場所をフィルタリング
            app.toilets = uniqueResults.filter(place => {
                const name = place.name.toLowerCase();
                const types = place.types || [];
                return (
                    name.includes('トイレ') ||
                    name.includes('toilet') ||
                    name.includes('restroom') ||
                    name.includes('wc') ||
                    name.includes('公衆便所') ||
                    types.includes('toilet') ||
                    (types.includes('park') && name.includes('公園'))
                );
            });

            // 距離でソート
            app.toilets.sort((a, b) => {
                const distA = calculateDistance(app.userLocation, a.geometry.location);
                const distB = calculateDistance(app.userLocation, b.geometry.location);
                return distA - distB;
            });

            if (app.toilets.length === 0) {
                showStatus('近くに公衆トイレが見つかりませんでした。', 'error');
            } else {
                displayToilets();
                showStatus(`${app.toilets.length}件の公衆トイレが見つかりました。`, 'success');
            }

            resolve();
        }).catch(reject);
    });
}

// トイレをマップと一覧に表示
function displayToilets() {
    // 既存のマーカーをクリア（現在地マーカーは残す）
    app.markers.forEach(marker => marker.setMap(null));
    app.markers = [];

    // トイレのマーカーを追加
    app.toilets.forEach((toilet, index) => {
        const marker = new google.maps.Marker({
            position: toilet.geometry.location,
            map: app.map,
            title: toilet.name,
            icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
                        <circle cx="20" cy="20" r="18" fill="#667eea" stroke="white" stroke-width="2"/>
                        <text x="20" y="28" font-size="20" text-anchor="middle" fill="white">🚻</text>
                    </svg>
                `),
                scaledSize: new google.maps.Size(40, 40)
            },
            animation: google.maps.Animation.DROP
        });

        // マーカークリック時の処理
        marker.addListener('click', () => {
            showToiletInfo(toilet, marker);
        });

        app.markers.push(marker);
    });

    // トイレ一覧を表示
    displayToiletList();
}

// トイレ一覧を表示
function displayToiletList() {
    const listElement = document.getElementById('toiletList');
    listElement.innerHTML = '<h3>近くの公衆トイレ</h3>';

    app.toilets.forEach((toilet, index) => {
        const distance = calculateDistance(app.userLocation, toilet.geometry.location);
        const distanceText = distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`;

        const item = document.createElement('div');
        item.className = 'toilet-item';
        item.innerHTML = `
            <h4>${index + 1}. ${toilet.name}</h4>
            <p>${toilet.vicinity || ''}</p>
            <p class="distance">距離: ${distanceText}</p>
        `;

        item.addEventListener('click', () => {
            showToiletInfo(toilet, app.markers[index]);
            app.map.setCenter(toilet.geometry.location);
            app.map.setZoom(17);
        });

        listElement.appendChild(item);
    });

    listElement.classList.add('show');
}

// トイレの詳細情報と案内を表示
function showToiletInfo(toilet, marker) {
    const distance = calculateDistance(app.userLocation, toilet.geometry.location);
    const distanceText = distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`;

    const content = `
        <div style="max-width: 300px;">
            <h3 style="margin-bottom: 10px; color: #667eea;">${toilet.name}</h3>
            <p style="margin-bottom: 8px;"><strong>住所:</strong> ${toilet.vicinity || '不明'}</p>
            <p style="margin-bottom: 15px;"><strong>距離:</strong> ${distanceText}</p>
            <button onclick="showRoute('${toilet.place_id}')" style="
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 8px;
                cursor: pointer;
                width: 100%;
                font-size: 1em;
                font-weight: bold;
            ">
                ここへのルートを表示
            </button>
        </div>
    `;

    app.infoWindow.setContent(content);
    app.infoWindow.open(app.map, marker);
}

// ルート案内を表示
window.showRoute = function(placeId) {
    const toilet = app.toilets.find(t => t.place_id === placeId);
    if (!toilet) return;

    showStatus('ルートを計算中...', 'info');

    const request = {
        origin: app.userLocation,
        destination: toilet.geometry.location,
        travelMode: google.maps.TravelMode.WALKING
    };

    app.directionsService.route(request, (result, status) => {
        if (status === google.maps.DirectionsStatus.OK) {
            app.directionsRenderer.setDirections(result);

            const route = result.routes[0].legs[0];
            showStatus(
                `徒歩ルート: 距離 ${route.distance.text}, 所要時間 約${route.duration.text}`,
                'success'
            );
        } else {
            showStatus('ルートの取得に失敗しました。', 'error');
        }
    });
};

// 2点間の距離を計算（km単位）
function calculateDistance(point1, point2) {
    const lat1 = point1.lat;
    const lng1 = point1.lng;
    const lat2 = typeof point2.lat === 'function' ? point2.lat() : point2.lat;
    const lng2 = typeof point2.lng === 'function' ? point2.lng() : point2.lng;

    const R = 6371; // 地球の半径（km）
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// マーカーをクリア
function clearMarkers() {
    app.markers.forEach(marker => marker.setMap(null));
    app.markers = [];
    app.directionsRenderer.setDirections({ routes: [] });
}

// ステータスメッセージを表示
function showStatus(message, type) {
    const statusElement = document.getElementById('status');
    statusElement.textContent = message;
    statusElement.className = `status show ${type}`;
}
