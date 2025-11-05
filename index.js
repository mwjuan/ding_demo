const axios = require('axios')
const _ = require('lodash')
const moment = require('moment');

// 浙大
let appKey = 'dinggcmpcwuayluxhubi';
let appSecret = 'Lr4GuC1Vo86W7VcgpC6r7dRnJRZYw-e-NKQtC6goQ84Nv9Jt9MtzrmuFjq5nuoFd'
// 金桥
// let appKey = 'dingcxsoh1sylo9sngxk';
// let appSecret = 'aImcC4nWpVoiErzOp2chmDgBfTonZYA6SqeWZKJ85Inwv462vXicvB06d3QFL1qJ'
let url = "https://oapi.dingtalk.com";
let http = axios.create();
let access_token = '';
let unionId = '';
let roomIds = [];
let events = []

async function gettoken() {
    // 获取token
    let result = await http.post(`https://api.dingtalk.com/v1.0/oauth2/accessToken`, { appKey, appSecret })
    access_token = result.data.accessToken;

    // 获取管理员账号
    let listadmin = await http.get(`${url}/topapi/user/listadmin?access_token=${access_token}`);
    listadmin = listadmin.data.result;
    let userId = _.find(listadmin, p => p.userid === '0362482354691283')?.userid;
    if (!userId) {
        userId = listadmin[0].userid;
    }

    // 根据管理员userId获取unionid
    let admin = await http.get(`${url}/topapi/v2/user/get?access_token=${access_token}&userid=${userId}`);
    unionId = admin.data.result.unionid;
    console.log({unionId});
}

// 创建会议室
async function createRoom() {
    var createRoomData = {
        "roomName": "测试创建会议室3",
        "unionId": unionId,
        "roomStatus": 0,
        "isvRoomId": "A102"
    };

    var createConfig = {
        method: 'post',
        url: 'https://api.dingtalk.com/v1.0/rooms/meetingrooms',
        headers: {
            'x-acs-dingtalk-access-token': access_token,
            'Content-Type': 'application/json'
        },
        data: createRoomData
    };

    axios(createConfig)
        .then(function (response) {
            console.log(JSON.stringify(response.data));
        })
        .catch(function (error) {
            console.log(error);
        });
}

// 更新会议室
async function updateRoom(roomId) {
    var data = JSON.stringify({
        "roomId": roomId,
        "unionId": "ASpuiSP0pMEJaOVPd8czjEQiEiE",
        "isvRoomId": "RoomCode_1"
    });

    var config = {
        method: 'put',
        url: 'https://api.dingtalk.com/v1.0/rooms/meetingRooms',
        headers: {
            'x-acs-dingtalk-access-token': 'edef3e4a12ea35c7927a53b3f7ec20ba',
            'Content-Type': 'application/json'
        },
        data: data
    };

    axios(config)
        .then(function (response) {
            console.log(JSON.stringify(response.data));
        })
        .catch(function (error) {
            console.log(error);
        });
}

// 查询会议室列表
async function getRooms() {
    var config = {
        method: 'get',
        url: `https://api.dingtalk.com/v1.0/rooms/meetingRoomLists?unionId=${unionId}`,
        headers: {
            'x-acs-dingtalk-access-token': access_token
        }
    };

    axios(config)
        .then(function (response) {
            console.log('会议室列表：', response.data.result);
            roomIds = _.map(response.data.result, 'roomId')
            getMeetings(roomIds);
        })
        .catch(function (error) {
            console.log(error);
        });
}

// 根据会议室id查询预订列表
async function getMeetings(roomIds) {
    let start = moment().clone().add(-1, 'day').startOf('day').toISOString();
    let end = moment().clone().add(1, 'day').endOf('day').toISOString();

    var fetchRoomStatus = {
        method: 'post',
        url: `https://api.dingtalk.com/v1.0/calendar/users/${unionId}/meetingRooms/schedules/query`,
        headers: {
            'x-acs-dingtalk-access-token': access_token
        },
        data: {
            roomIds,
            startTime: start,
            endTime: end
        }
    }

    axios(fetchRoomStatus)
        .then(function (response) {
            console.log('会议列表：', response.data);
            _.each(response.data.scheduleInformation, p => {
                _.each(p.scheduleItems, s => {
                    events.push({ userId: s.organizer.id, eventId: s.eventId })
                })
            })

            _.each(events, event => {
                var fetchEventDetail = {
                    method: 'get',
                    url: `https://api.dingtalk.com/v1.0/calendar/users/${event.userId}/calendars/primary/events/${event.eventId}`,
                    headers: {
                        'x-acs-dingtalk-access-token': access_token
                    }
                }

                axios(fetchEventDetail)
                    .then(function (response) {
                        console.log('日程详情', response.data)
                    })
                    .catch(function (error) {
                        console.log(error);
                    });
            })
        })
        .catch(function (error) {
            console.log(error);
        });
}

gettoken();
