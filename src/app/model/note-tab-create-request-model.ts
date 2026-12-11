export class NoteTabCreateRequestModel {
        public id:string;
        public slug:string;
        public title:string;
        public content:string;
        public content_format: 'markdown' = 'markdown';
        public visibility:number;
        public order_index:number;
        public status:number;
        public createdon:number;
}
